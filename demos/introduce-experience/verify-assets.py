"""Verify the source meshes and handoff poses without writing to any source asset."""
import gzip
import json
import math
from pathlib import Path
import runpy
import struct

import bpy

ROOT = Path(__file__).resolve().parent
LAB = ROOT.parent / "animation-lab"
SOURCE = LAB / "assets"
preparation = runpy.run_path(str(LAB / "blender" / "prepare.py"))
basic_file = "basic-assembly.glb"
doc, binary = preparation["glb"](basic_file)
clip = next(animation for animation in doc["animations"] if animation["name"] == "Assemble_Optimized")
basic_variants = doc["extensions"]["KHR_materials_variants"]["variants"]
assert [variant["name"] for variant in basic_variants] == ["White Edition", "Black Edition"]


def read_accessor(index, columns):
    accessor = doc["accessors"][index]
    view = doc["bufferViews"][accessor["bufferView"]]
    stride = view.get("byteStride", columns * 4)
    start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    return [struct.unpack_from(f"<{columns}f", binary, start + row * stride)
            for row in range(accessor["count"])]


first, last, durations = {}, {}, []
for channel in clip["channels"]:
    target = channel["target"]
    assert target["path"] == "translation"
    node = doc["nodes"][target["node"]]
    sampler = clip["samplers"][channel["sampler"]]
    times = read_accessor(sampler["input"], 1)
    transforms = read_accessor(sampler["output"], 3)
    first[node["name"]], last[node["name"]] = transforms[0], transforms[-1]
    durations.append(times[-1][0])
    assert math.dist(transforms[-1], node.get("translation", [0, 0, 0])) < 1e-6
assert len(first) == 6 and all(abs(length - 5.8) < 1e-4 for length in durations)

samples = json.loads((SOURCE / "surface-targets.json").read_text())
assert samples["pose"] == {name: list(value) for name, value in first.items()}
sample_groups = samples["groups"]
assert len(sample_groups) == 7
points_per_group = {len(group["surface"]) // 3 for group in sample_groups}
assert points_per_group == {256}
for group in sample_groups:
    assert len(group["surface"]) == len(group["outline"]) == 256 * 3
    assert all(math.isfinite(coordinate) for field in ("surface", "outline") for coordinate in group[field])
exploded_meshes = preparation["load"](basic_file, first)
exploded = {mesh.name: mesh.matrix_world.copy() for mesh in exploded_meshes}
rest_meshes = preparation["load"](basic_file, last)
for mesh in rest_meshes:
    assert mesh.name in exploded and len(mesh.data.vertices) > 0
assert any(mesh.matrix_world != exploded[mesh.name] for mesh in rest_meshes)

chunks = json.loads((SOURCE / "fragments.json").read_text())["chunks"]
packed = gzip.decompress((SOURCE / "fragments.bin.gz").read_bytes())
assert len(chunks) == 211 and all(piece["origin"] == piece["end"] for piece in chunks)
assert sum(piece["vertices"] for piece in chunks) * 7 * 4 == len(packed)

pro = ROOT / "assets" / "pro-variants.glb"
pro_binary = pro.read_bytes()
json_length, = struct.unpack_from("<I", pro_binary, 12)
pro_doc = json.loads(pro_binary[20:20 + json_length])
variant_names = [variant["name"] for variant in pro_doc["extensions"]["KHR_materials_variants"]["variants"]]
assert variant_names == ["A_IvoryBody_GraphiteCrown", "B_GraphiteBody_IvoryCrown"]
assert {i for mesh in pro_doc["meshes"] for primitive in mesh["primitives"]
        for mapping in primitive.get("extensions", {}).get("KHR_materials_variants", {}).get("mappings", [])
        for i in mapping["variants"]} == {0, 1}
bpy.ops.wm.read_factory_settings(use_empty=True)
assert "FINISHED" in bpy.ops.import_scene.gltf(filepath=str(pro))
pro_meshes = [mesh.name for mesh in bpy.context.scene.objects if mesh.type == "MESH"]

masters = ROOT / "source-blender"
assert "FINISHED" in bpy.ops.wm.open_mainfile(filepath=str(masters / "sitas_basic_master.blend"))
placeholders = {name: bpy.data.objects[name].type for name in (
    "PLACEHOLDER_Main_PCB_No_Geometry",
    "PLACEHOLDER_Secure_Chip_No_Geometry",
    "PLACEHOLDER_Image_Sensor_No_Geometry",
)}
assert set(placeholders.values()) == {"EMPTY"}
assembly_actions = [action.name for action in bpy.data.actions if "Assemble_Optimized" in action.name]
assert len(assembly_actions) == 6
assert "FINISHED" in bpy.ops.wm.open_mainfile(filepath=str(masters / "sitas_pro_master.blend"))

print(json.dumps({
    "blender": bpy.app.version_string,
    "assembleClip": clip["name"],
    "seconds": round(durations[0], 3),
    "translationTracks": len(first),
    "basicMeshCount": len(rest_meshes),
    "basicVariantNames": [variant["name"] for variant in basic_variants],
    "sampleGroups": [group["name"] for group in sample_groups],
    "samplePairs": sum(len(group["surface"]) // 3 for group in sample_groups),
    "fragmentCount": len(chunks),
    "fragmentTriangles": sum(piece["vertices"] for piece in chunks) // 3,
    "proVariantNames": variant_names,
    "proMeshCount": len(pro_meshes),
    "basicMasterActions": assembly_actions,
    "basicMasterPlaceholders": placeholders,
    "checks": ["sample pose matches Assemble first frame", "Assemble endpoint matches assembled GLB",
               "fragment coordinates reconstruct their source pivots", "both Pro variants map to the same mesh file"],
}, indent=2))
