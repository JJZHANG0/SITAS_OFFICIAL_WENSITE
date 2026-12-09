"""Bake portable studio finishes into copies of the approved SITAS GLBs.

Run with Blender in background mode. The original geometry, transforms,
variant names and animation bytes are retained.
"""
from array import array
from copy import deepcopy
import json
import math
from pathlib import Path
import struct
import sys
import tempfile

import bpy
from mathutils import Matrix, Quaternion, Vector, noise

ROOT = Path(__file__).resolve().parents[1]
TEXTURE_SIZE = 192
UV_REPEAT = 76
PROJECT = ((1, 0, .53), (-.18, 1, .37))


def glb_read(path):
    content = path.read_bytes()
    magic, version, size, json_size, chunk = struct.unpack_from("<4sIIII", content)
    assert (magic, version, size, chunk) == (b"glTF", 2, len(content), 0x4E4F534A)
    return json.loads(content[20:20 + json_size]), bytearray(content[28 + json_size:])


def glb_write(path, doc, binary):
    binary.extend(b"\0" * (-len(binary) % 4))
    doc["buffers"][0]["byteLength"] = len(binary)
    metadata = json.dumps(doc, separators=(",", ":")).encode()
    metadata += b" " * (-len(metadata) % 4)
    path.write_bytes(struct.pack("<4sIIII", b"glTF", 2, 28 + len(metadata) + len(binary),
                                len(metadata), 0x4E4F534A) + metadata
                     + struct.pack("<II", len(binary), 0x004E4942) + binary)


def append_view(doc, binary, data, target=None):
    binary.extend(b"\0" * (-len(binary) % 4))
    view = {"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)}
    if target is not None:
        view["target"] = target
    binary.extend(data)
    index = len(doc["bufferViews"])
    doc["bufferViews"].append(view)
    return index


def add_texture(doc, binary, path):
    view = append_view(doc, binary, path.read_bytes())
    index = len(doc["images"])
    doc["images"].append({"name": path.stem, "bufferView": view, "mimeType": "image/png"})
    texture = len(doc["textures"])
    doc["textures"].append({"sampler": 0, "source": index})
    return texture


def bake_textures(directory):
    """Create tileable linear roughness and tangent-space normal data in Blender."""
    size = TEXTURE_SIZE
    tau = 2 * math.pi
    depth = []
    for y in range(size):
        for x in range(size):
            angle_x, angle_y = x * tau / size, y * tau / size
            # A periodic input keeps the texture seamless at each repeat.
            point = Vector((math.cos(angle_x) * (11 + math.cos(angle_y) * 4),
                            math.sin(angle_x) * (11 + math.cos(angle_y) * 4),
                            math.sin(angle_y) * 11))
            fine = noise.noise_vector(point * 1.9, noise_basis="PERLIN_ORIGINAL")[0]
            grain = noise.noise_vector(point * .79, noise_basis="PERLIN_ORIGINAL")[1]
            depth.append(fine * .52 + grain * .48)
    normal, rough, metal_normal, metal_rough, glass = (array("f") for _ in range(5))

    def height(x, y):
        return depth[(y % size) * size + x % size]

    def normal_pixel(nx, ny):
        scale = .5 / math.sqrt(1 + nx * nx + ny * ny)
        return (.5 + nx * scale, .5 + ny * scale, .5 + scale, 1)

    for y in range(size):
        for x in range(size):
            value = height(x, y)
            du = height(x + 1, y) - height(x - 1, y)
            dv = height(x, y + 1) - height(x, y - 1)
            normal.extend(normal_pixel(-du * 1.6, dv * 1.6))
            # glTF packs metallic into blue and roughness into green.
            rough.extend((1, .76 + value * .22, 1, 1))
            radial = math.sin(y * tau * 23 / size) * .26 + math.sin(y * tau * 31 / size) * .13
            metal_normal.extend(normal_pixel(-du * .38, dv * 1.5 + radial))
            metal_rough.extend((1, .71 + value * .13 + radial * .15, 1, 1))
            # The screen's anti-reflection coating reduces the response below
            # the diagonal, while the room light determines the reflection.
            edge = min(1, max(0, ((x + .92 * y) / (size - 1) - 1.08) / .18))
            glass.extend((1, 1, 1, .105 + .69 * edge * edge * (3 - 2 * edge)))
    paths = {}
    for name, pixels in (("satin-normal", normal), ("satin-roughness", rough),
                         ("brushed-normal", metal_normal), ("brushed-roughness", metal_rough),
                         ("display-coating", glass)):
        image = bpy.data.images.new(name, width=size, height=size, alpha=name == "display-coating")
        image.colorspace_settings.name = "Non-Color"
        image.pixels.foreach_set(pixels)
        path = directory / f"{name}.png"
        image.filepath_raw = str(path)
        image.file_format = "PNG"
        image.save()
        bpy.data.images.remove(image)
        paths[name] = path
    return paths


def world_matrices(doc):
    result = {}

    def visit(index, parent):
        node = doc["nodes"][index]
        if "matrix" in node:
            values = node["matrix"]
            local = Matrix([[values[column * 4 + row] for column in range(4)] for row in range(4)])
        else:
            x, y, z, w = node.get("rotation", (0, 0, 0, 1))
            local = Matrix.LocRotScale(node.get("translation", (0, 0, 0)),
                                       Quaternion((w, x, y, z)), node.get("scale", (1, 1, 1)))
        world = parent @ local
        if "mesh" in node:
            result[node["mesh"]] = world
        for child in node.get("children", []):
            visit(child, world)

    for root in doc["scenes"][doc.get("scene", 0)]["nodes"]:
        visit(root, Matrix.Identity(4))
    return result


def oled_trim_tint(x, y, z):
    if abs(x) > .01415 or not .06135 <= y <= .08165 or not .0198 <= z <= .0231:
        return 1
    return .065 + .935 * min(1, max(0, (z - .02155) / .0014))


def add_surface_attributes(doc, binary, textured, coated, basic):
    matrices = world_matrices(doc)
    trim_mesh = next((node["mesh"] for node in doc["nodes"] if node["name"] == "06_Exterior_Cover"), -1)
    for mesh_index, mesh in enumerate(doc["meshes"]):
        for primitive in mesh["primitives"]:
            materials = {primitive["material"]}
            for mapping in primitive.get("extensions", {}).get("KHR_materials_variants", {}).get("mappings", []):
                materials.add(mapping["material"])
            attributes = primitive["attributes"]
            display = bool(materials.intersection(coated))
            if (not display and not materials.intersection(textured)) or "TEXCOORD_0" in attributes:
                continue
            position = doc["accessors"][attributes["POSITION"]]
            layout = doc["bufferViews"][position["bufferView"]]
            offset = layout.get("byteOffset", 0) + position.get("byteOffset", 0)
            stride = layout.get("byteStride", 12)
            samples = array("f")
            tint = array("f") if basic and mesh_index == trim_mesh else None
            for index in range(position["count"]):
                local = Vector(struct.unpack_from("<3f", binary, offset + index * stride))
                xyz = matrices[mesh_index] @ local
                if display:
                    v_axis = 1 if basic else 2
                    normal_uv = tuple((local[axis] - position["min"][axis]) /
                                      (position["max"][axis] - position["min"][axis]) for axis in (0, v_axis))
                    samples.extend((normal_uv[0], 1 - normal_uv[1] if basic else normal_uv[1]))
                else:
                    samples.extend(UV_REPEAT * sum(value * scale for value, scale in zip(xyz, row)) for row in PROJECT)
                if tint is not None:
                    tint.extend([oled_trim_tint(*xyz)] * 3)
            if sys.byteorder != "little":
                samples.byteswap()
            view = append_view(doc, binary, samples.tobytes(), 34962)
            attributes["TEXCOORD_0"] = len(doc["accessors"])
            doc["accessors"].append({"bufferView": view, "componentType": 5126,
                                     "count": position["count"], "type": "VEC2"})
            if tint is not None:
                if sys.byteorder != "little":
                    tint.byteswap()
                view = append_view(doc, binary, tint.tobytes(), 34962)
                attributes["COLOR_0"] = len(doc["accessors"])
                doc["accessors"].append({"bufferView": view, "componentType": 5126,
                                         "count": position["count"], "type": "VEC3"})


# Values are scene-linear. Satin plastics, coated display glass, and machined
# metal have separate surfaces so their highlights respond individually.
FINISHES = {
    "Satin Ivory": ((.78, .724, .653), 0, .49, .16, .28, .90, "satin"),
    "Satin Graphite": ((.031, .031, .031), 0, .53, .05, .35, .62, "satin"),
    "Flush Cover Inserts": (None, 0, .49, .12, .30, .90, "satin"),
    "Control Face": (None, .63, .33, .15, .22, .90, "brushed"),
    "Satin Metal Controls": ((.51, .49, .46), .97, .37, .26, .20, .92, "brushed"),
    "OLED Glass": ((.0031, .0037, .0042), 0, .090, .12, .104, 1, None),
    "Optical Element": (None, .04, .095, .8, .095, 1, None),
    "Pro / Brushed Silver": ((.52, .50, .46), .96, .36, .22, .20, .95, "brushed"),
    "Pro / Dark Machined Metal": (None, .86, .36, .13, .21, .88, "brushed"),
    "Pro / Carbon Graphite": ((.038, .035, .032), 0, .51, .07, .32, .87, "satin"),
    "Pro / Oyster Ivory": ((.763, .701, .609), 0, .47, .18, .27, .95, "satin"),
    "Pro / Dark Anodized Metal": ((.051, .047, .043), .56, .48, .18, .28, .90, "brushed"),
    "Pro / Black — display bezel": ((.014, .015, .016), .06, .34, .24, .18, .95, None),
    "Pro / Black — cover glass": ((.003, .0037, .0044), 0, .091, .12, .105, 1, None),
}


def match_finish(name):
    return next((values for key, values in FINISHES.items() if name.split(" — ")[0] == key or name == key), None)


def split_basic_side_control(doc):
    side_button = next(node for node in doc["nodes"] if node["name"] == "05_Button_Face")
    primitive = doc["meshes"][side_button["mesh"]]["primitives"][0]
    mapping = primitive["extensions"]["KHR_materials_variants"]["mappings"]
    for pair in mapping:
        material = deepcopy(doc["materials"][pair["material"]])
        # White side control reads as satin warm silver; the graphite button
        # retains a darker center. The top switch has its original darker face.
        tone = (.47, .414, .33) if pair["variants"] == [0] else (.056, .051, .045)
        material["pbrMetallicRoughness"]["baseColorFactor"] = [*tone, 1]
        if primitive["material"] == pair["material"]:
            primitive["material"] = len(doc["materials"])
        pair["material"] = len(doc["materials"])
        doc["materials"].append(material)


def make(source, output, textures, basic):
    doc, binary = glb_read(source)
    assert not any(doc.get(key) for key in ("textures", "images", "samplers"))
    original_geometry = {accessor for mesh in doc["meshes"] for primitive in mesh["primitives"]
                         for accessor in (*primitive["attributes"].values(), primitive["indices"])}
    old_byte_count = len(binary)
    doc["images"], doc["textures"] = [], []
    doc["samplers"] = [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}]
    ids = {name: add_texture(doc, binary, path) for name, path in textures.items()}
    doc["samplers"].append({"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071})
    doc["textures"][ids["display-coating"]]["sampler"] = 1
    if basic:
        split_basic_side_control(doc)
    textured = set()
    coated = set()
    for i, material in enumerate(doc["materials"]):
        finish = match_finish(material["name"])
        if finish is None:
            continue
        color, metallic, roughness, coat, coat_roughness, specular, texture = finish
        pbr = material["pbrMetallicRoughness"]
        if color:
            pbr["baseColorFactor"] = [*color, 1]
        pbr["metallicFactor"], pbr["roughnessFactor"] = metallic, roughness
        extensions = material.setdefault("extensions", {})
        extensions["KHR_materials_clearcoat"] = {"clearcoatFactor": coat, "clearcoatRoughnessFactor": coat_roughness}
        extensions.setdefault("KHR_materials_specular", {})["specularFactor"] = specular
        if material["name"] in ("OLED Glass", "Pro / Black — cover glass"):
            extensions["KHR_materials_specular"]["specularTexture"] = {"index": ids["display-coating"]}
            coated.add(i)
        if texture:
            pbr["metallicRoughnessTexture"] = {"index": ids[f"{texture}-roughness"]}
            material["normalTexture"] = {"index": ids[f"{texture}-normal"],
                                         "scale": .27 if texture == "satin" else .21}
            textured.add(i)
    add_surface_attributes(doc, binary, textured, coated, basic)
    glb_write(output, doc, binary)
    original_doc, original_binary = glb_read(source)
    updated_doc, updated_binary = glb_read(output)
    assert original_binary == updated_binary[:old_byte_count]
    assert all(original_doc["accessors"][i] == updated_doc["accessors"][i] for i in original_geometry)
    assert original_doc.get("animations") == updated_doc.get("animations")
    assert original_doc["nodes"] == updated_doc["nodes"]
    assert original_doc["extensions"] == updated_doc["extensions"]
    print(f"{output.name}: {len(textured)} textured materials; geometry, nodes and animation data verified")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="sitas-studio-") as folder:
        textures = bake_textures(Path(folder))
        assets = ROOT / "assets"
        make(ROOT.parent / "animation-lab/assets/basic-assembly.glb", assets / "basic-studio.glb", textures, basic=True)
        make(assets / "pro-variants.glb", assets / "pro-studio.glb", textures, basic=False)

    for output in (assets / "basic-studio.glb", assets / "pro-studio.glb"):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        assert "FINISHED" in bpy.ops.import_scene.gltf(filepath=str(output))
        assert len([obj for obj in bpy.context.scene.objects if obj.type == "MESH"]) > 10
        assert len([mat for mat in bpy.data.materials if mat.node_tree and
                    any(node.type == "NORMAL_MAP" for node in mat.node_tree.nodes)]) > 0
        print(f"Blender validated import: {output.name}")
