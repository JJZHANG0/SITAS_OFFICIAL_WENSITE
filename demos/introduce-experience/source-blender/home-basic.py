"""Bake the approved studio details into a Home Basic GLB with the authored assembly intact.

Run with Blender in background mode and this script as -P home-basic.py.
"""
from array import array
from copy import deepcopy
from pathlib import Path
import runpy
import sys

import bpy
from mathutils import Vector

DIR = Path(__file__).resolve().parent
ASSETS = DIR.parent / "assets"
STUDIO = runpy.run_path(str(DIR / "studio-finishes.py"))
PHOTO = runpy.run_path(str(DIR / "studio-packshots.py"))
SOURCE = ASSETS / "basic-studio.glb"
OUTPUT = ASSETS / "basic-home.glb"


def to_gltf(vector):
    return Vector((vector.x, vector.z, -vector.y))


def accessor(doc, binary, points, size, bounds=False):
    flat = array("f", (component for point in points for component in point))
    if sys.byteorder != "little":
        flat.byteswap()
    view = STUDIO["append_view"](doc, binary, flat.tobytes(), 34962)
    index = len(doc["accessors"])
    descriptor = {"bufferView": view, "componentType": 5126, "count": len(points), "type": f"VEC{size}"}
    if bounds:
        descriptor["min"] = [min(point[i] for point in points) for i in range(size)]
        descriptor["max"] = [max(point[i] for point in points) for i in range(size)]
    doc["accessors"].append(descriptor)
    return index


def index_accessor(doc, binary, indices, vertex_count):
    fmt, component = ("H", 5123) if vertex_count <= 65536 else ("I", 5125)
    packed = array(fmt, indices)
    if sys.byteorder != "little":
        packed.byteswap()
    view = STUDIO["append_view"](doc, binary, packed.tobytes(), 34963)
    index = len(doc["accessors"])
    doc["accessors"].append({"bufferView":view,"componentType":component,"count":len(indices),"type":"SCALAR"})
    return index


def refined_primitives(doc, binary, evaluated, world, original, cover=False, display=False, rim=None):
    mesh = evaluated.to_mesh()
    mesh.calc_loop_triangles()
    inverse = world.inverted()
    normals = evaluated.matrix_world.to_3x3().inverted().transposed()
    transform_normals_to_local = world.to_3x3().transposed()
    weights = {}
    for triangle in mesh.loop_triangles:
        bucket = weights.setdefault(triangle.material_index, ([], [], [], []))
        positions, shading, uv, colors = bucket
        for index, loop in zip(triangle.vertices, triangle.loops):
            position = to_gltf(evaluated.matrix_world @ mesh.vertices[index].co)
            normal = to_gltf(normals @ mesh.corner_normals[loop].vector)
            positions.append(inverse @ position)
            shading.append((transform_normals_to_local @ normal).normalized())
            if display:
                uv.append((position.x / .02755 + .5, 1 - (position.y - .061865) / .01935))
            else:
                uv.append(tuple(STUDIO["UV_REPEAT"] * sum(v*s for v,s in zip(position,row))
                                for row in STUDIO["PROJECT"]))
            if cover:
                tint = STUDIO["oled_trim_tint"](*position)
                colors.append((tint,tint,tint))
    evaluated.to_mesh_clear()
    primitives = []
    for material, (positions, shading, uv, colors) in sorted(weights.items()):
        primitive = deepcopy(original)
        unique = {}
        vertices, indices = [], []
        for i, (position, normal, texcoord) in enumerate(zip(positions, shading, uv)):
            key = (tuple(position), tuple(normal), texcoord, colors[i] if colors else None)
            if key not in unique:
                unique[key] = len(vertices)
                vertices.append(i)
            indices.append(unique[key])
        primitive["indices"] = index_accessor(doc,binary,indices,len(vertices))
        attrs = {
            "POSITION": accessor(doc,binary,[positions[i] for i in vertices],3,True),
            "NORMAL": accessor(doc,binary,[shading[i] for i in vertices],3),
            "TEXCOORD_0": accessor(doc,binary,[uv[i] for i in vertices],2),
        }
        if colors:
            attrs["COLOR_0"] = accessor(doc,binary,[colors[i] for i in vertices],3)
        primitive["attributes"] = attrs
        if display and material == 0:
            primitive["material"] = rim
            primitive.pop("extensions", None)
        primitives.append(primitive)
    return primitives


def bake():
    doc, binary = STUDIO["glb_read"](SOURCE)
    original_doc, original_binary = STUDIO["glb_read"](SOURCE)
    matrices = STUDIO["world_matrices"](doc)
    assert "FINISHED" in bpy.ops.import_scene.gltf(filepath=str(SOURCE))
    for obj in bpy.context.scene.objects:
        obj.animation_data_clear()
    bpy.context.view_layer.update()
    rim = len(doc["materials"])
    doc["materials"].append({
        "name":"Polished graphite OLED rim",
        "pbrMetallicRoughness":{"baseColorFactor":[.018,.017,.016,1],"metallicFactor":.15,"roughnessFactor":.255},
        "extensions":{"KHR_materials_clearcoat":{"clearcoatFactor":.18,"clearcoatRoughnessFactor":.19}},
    })
    changed = []
    for node in doc["nodes"]:
        name = node["name"]
        cover = name == "06_Exterior_Cover"
        casing = cover or name == "01_Outer_Housing_and_Socket"
        shallow_switch = name in {"05_Button_Face","05_Button_Metal_Body","05_Power_Mark"}
        display = name == "03_OLED_Display_Glass"
        if not (casing or shallow_switch or display):
            continue
        if display:
            obj = PHOTO["make_display"]()
        else:
            obj = bpy.data.objects[name]
            if casing:
                PHOTO["soften_packshot_edges"](obj)
            if shallow_switch:
                for vertex in obj.data.vertices:
                    if vertex.co.x < 0:
                        vertex.co.x *= .51
                obj.data.update()
        bpy.context.view_layer.update()
        evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = doc["meshes"][node["mesh"]]
        assert len(mesh["primitives"]) == 1
        mesh["primitives"] = refined_primitives(doc,binary,evaluated,matrices[node["mesh"]],
                                                 mesh["primitives"][0],cover,display,rim)
        changed.append(name)
    STUDIO["glb_write"](OUTPUT,doc,binary)
    result, packed = STUDIO["glb_read"](OUTPUT)
    assert result["nodes"] == original_doc["nodes"]
    assert result["animations"] == original_doc["animations"]
    assert result["extensions"] == original_doc["extensions"]
    assert packed[:len(original_binary)] == original_binary
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert "FINISHED" in bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    print("HOME BASIC READY", OUTPUT, changed, "original poses, variants and animation bytes preserved")


if __name__ == "__main__":
    bake()
