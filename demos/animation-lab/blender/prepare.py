"""Generate deterministic GLB-space surface targets and volumetric fragments with Blender.

Run: Blender -b --python-exit-code 1 -P demos/animation-lab/blender/prepare.py
"""
from array import array
from bisect import bisect_left
from collections import defaultdict
import gzip
import json
import math
from pathlib import Path
import random
import struct
import sys

import bpy
from mathutils import Vector

ASSETS = Path(__file__).resolve().parents[1] / "assets"
SEED = 230517
POINTS_PER_GROUP = 256
COMPONENTS = ["Housing", "PowerSwitch", "OLED", "Camera", "SideButton", "Cover", "RetainingBracket"]
SHELL = {"01_Outer_Housing_and_Socket", "06_Exterior_Cover", "06_Flush_Cover_Inserts"}


def glb(filename):
    binary = (ASSETS / filename).read_bytes()
    size, = struct.unpack_from("<I", binary, 12)
    return json.loads(binary[20:20 + size]), binary[28 + size:]


def first_pose(filename, name):
    data, binary = glb(filename)
    clip = next(a for a in data["animations"] if a["name"] == name)
    pose = {}
    for channel in clip["channels"]:
        target = channel["target"]
        assert target["path"] == "translation"
        access = data["accessors"][clip["samplers"][channel["sampler"]]["output"]]
        view = data["bufferViews"][access["bufferView"]]
        value = struct.unpack_from("<3f", binary, view.get("byteOffset", 0) + access.get("byteOffset", 0))
        pose[data["nodes"][target["node"]]["name"]] = value
    assert len(pose) == 6
    return pose


def load(filename, pose=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert "FINISHED" in bpy.ops.import_scene.gltf(filepath=str(ASSETS / filename))
    for obj in bpy.context.scene.objects:
        obj.animation_data_clear()
        if pose and obj.name in pose:
            x, y, z = pose[obj.name]
            obj.location = (x, -z, y)
    bpy.context.view_layer.update()
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


def gltf_vector(v):
    return Vector((v.x, v.z, -v.y))


def round_vector(v):
    return [round(k, 7) for k in v]


def triangles(mesh):
    data = mesh.data
    data.calc_loop_triangles()
    normal_matrix = mesh.matrix_world.to_3x3().inverted().transposed()
    for face in data.loop_triangles:
        verts = [gltf_vector(mesh.matrix_world @ data.vertices[i].co) for i in face.vertices]
        normals = [gltf_vector(normal_matrix @ data.corner_normals[i].vector).normalized()
                   for i in face.loops]
        if (verts[1] - verts[0]).cross(verts[2] - verts[0]).length_squared > 1e-22:
            yield verts, normals


def weighted_bucket(items, weight):
    total = 0
    cumulative = []
    for item in items:
        total += weight(item)
        cumulative.append(total)
    assert total > 0
    return cumulative, total


def pick(items, weights, rng):
    cumulative, total = weights
    return items[bisect_left(cumulative, rng.random() * total)]


def xyz_key(v):
    return tuple(round(x * 10000000) for x in v)


def sample_groups(meshes, pose):
    rng = random.Random(SEED)
    grouped = defaultdict(list)
    for mesh in meshes:
        grouped[int(mesh.name.split("_", 1)[0])].extend(v for v, _ in triangles(mesh))
    groups = []
    for index, name in enumerate(COMPONENTS, start=1):
        faces = grouped[index]
        weights = weighted_bucket(faces, lambda t: (t[1]-t[0]).cross(t[2]-t[0]).length)
        neighbors = defaultdict(list)
        for a, b, c in faces:
            normal = (b-a).cross(c-a).normalized()
            for start, end in ((a,b), (b,c), (c,a)):
                neighbors[tuple(sorted((xyz_key(start), xyz_key(end))))].append((start,end,normal))
        edges = [(records[0][0], records[0][1]) for records in neighbors.values()
                 if len(records) == 1 or records[0][2].dot(records[-1][2]) < .81]
        lengths = weighted_bucket(edges, lambda edge: (edge[0]-edge[1]).length)
        surface, outline = [], []
        for _ in range(POINTS_PER_GROUP):
            a,b,c = pick(faces, weights, rng)
            r, t = math.sqrt(rng.random()), rng.random()
            surface.extend(round_vector(a*(1-r) + b*(r*(1-t)) + c*(r*t)))
            a,b = pick(edges, lengths, rng)
            outline.extend(round_vector(a.lerp(b, rng.random())))
        groups.append({"name": name, "surface": surface, "outline": outline})
    return {"space": "glTF; metres; Y-up", "seed": SEED, "clip": "Assemble_Optimized",
            "pose": pose, "groups": groups}


def clip_axis(polygon, axis, edge, above):
    if not polygon:
        return []
    result = []
    previous = polygon[-1]
    was_inside = (previous[0][axis] >= edge) if above else (previous[0][axis] <= edge)
    for point in polygon:
        inside = (point[0][axis] >= edge) if above else (point[0][axis] <= edge)
        if inside != was_inside:
            ratio = (edge-previous[0][axis])/(point[0][axis]-previous[0][axis])
            result.append((previous[0].lerp(point[0],ratio),previous[1].lerp(point[1],ratio).normalized()))
        if inside:
            result.append(point)
        previous,was_inside = point,inside
    return result


def bands(polygon, axis, spacing, shift):
    lower = math.floor((min(v[0][axis] for v in polygon)-shift)/spacing)
    upper = math.floor((max(v[0][axis] for v in polygon)-shift)/spacing)
    for band in range(lower,upper+1):
        piece = clip_axis(polygon,axis,shift+band*spacing,True)
        piece = clip_axis(piece,axis,shift+(band+1)*spacing,False)
        if len(piece) >= 3:
            yield band,piece


def partition(verts,normals):
    # Stagger adjacent rows. Clipping real triangles to each spatial cell prevents long splinters
    # irrespective of the CAD tessellation and exactly preserves the original outer surface.
    cell = .010
    for y,row in bands(list(zip(verts,normals)),1,cell,0):
        for z,slice_ in bands(row,2,cell,(y%3-1)*.0018):
            for x,piece in bands(slice_,0,cell,((y+z)%3-1)*.0022):
                for i in range(1,len(piece)-1):
                    a,b,c = piece[0],piece[i],piece[i+1]
                    if (b[0]-a[0]).cross(c[0]-a[0]).length_squared > 1e-20:
                        yield (x,y,z),(a,b,c)


def write_fragments(meshes):
    rng = random.Random(SEED)
    model_center = Vector((0, .049, 0))
    records, packed = [], array("f")
    for mesh in sorted(meshes, key=lambda item: item.name):
        if mesh.name not in SHELL:
            continue
        buckets = defaultdict(list)
        source_area = cut_area = 0.0
        for vertices, normals in triangles(mesh):
            source_area += (vertices[1]-vertices[0]).cross(vertices[2]-vertices[0]).length
            for key,face in partition(vertices,normals):
                buckets[key].append(face)
                a,b,c = (item[0] for item in face)
                cut_area += (b-a).cross(c-a).length
        assert math.isclose(source_area,cut_area,rel_tol=2e-5), (mesh.name,source_area,cut_area)
        for key, faces in sorted(buckets.items()):
            start = len(packed)//7
            pivot = sum((pt for face in faces for pt,_ in face),Vector())/(3*len(faces))
            direction = pivot-model_center
            direction.y *= .62
            direction += Vector((rng.uniform(-.32,.32)*.01, 0, rng.uniform(-.32,.32)*.01))
            direction.normalize()
            travel = direction*rng.uniform(.009,.024)+Vector((0,rng.uniform(.001,.007),0))
            axis = Vector((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-1,1))).normalized()
            edges = defaultdict(list)
            for face in faces:
                for point, normal in face:
                    packed.extend((*point,*normal,0.0))
                for i,j in ((0,1),(1,2),(2,0)):
                    p1,n1=face[i]
                    p2,n2=face[j]
                    edges[tuple(sorted((xyz_key(p1),xyz_key(p2))))].append((p1,p2,n1,n2))
            # Extrude a shallow backing and boundary walls along each real patch.
            depth = .00046
            for face in faces:
                for point,normal in reversed(face):
                    packed.extend((*(point-normal*depth),*(-normal),1.0))
            for edge in edges.values():
                if len(edge) != 1:
                    continue
                a,b,na,nb=edge[0]
                back_a,back_b=a-na*depth,b-nb*depth
                normal=(back_a-a).cross(b-a).normalized()
                for point in (a,back_a,b,b,back_a,back_b):
                    packed.extend((*point,*normal,1.0))
            records.append({"component": mesh.name, "start": start, "vertices": len(packed)//7-start,
                            "origin": round_vector(pivot), "float":round_vector(pivot+travel),
                            "end":round_vector(pivot), "axis":round_vector(axis),
                            "angle":round(rng.uniform(-.40,.40),6),
                            "delay":round(rng.uniform(0,.16),6), "rank":round(rng.random(),6)})
    if sys.byteorder != "little":
        packed.byteswap()
    for i, piece in enumerate(sorted(records, key=lambda item: item["rank"]),start=1):
        piece["rank"] = round(i/len(records),8)
    (ASSETS/"fragments.bin.gz").write_bytes(gzip.compress(packed.tobytes(),compresslevel=6,mtime=0))
    (ASSETS/"fragments.json").write_text(json.dumps({"space":"glTF; metres; Y-up", "stride":7,
        "seed":SEED,"chunks":records},separators=(",",":")),encoding="utf-8")
    return len(records),len(packed)//21


if __name__ == "__main__":
    pose = first_pose("basic-assembly.glb","Assemble_Optimized")
    samples = sample_groups(load("basic-assembly.glb",pose),pose)
    (ASSETS/"surface-targets.json").write_text(json.dumps(samples,separators=(",",":")),encoding="utf-8")
    pieces, triangles_count = write_fragments(load("basic-white.glb"))
    assert len(samples["groups"]) == 7 and pieces > 50
    print(f"ASSET PASS: {len(samples['groups'])*POINTS_PER_GROUP} surface/outline pairs, "
          f"{pieces} source-surface fragments, {triangles_count} fragment triangles")
