"""Render SITAS product stills from the existing Studio GLBs using Blender Cycles.

Blender -b --python-exit-code 1 -P studio-packshots.py -- OUTPUT [draft]
"""
import json
import math
from pathlib import Path
import struct
import sys
import tempfile

import bmesh
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = Path(ARGS[0]).resolve() if ARGS else ROOT / "assets" / "packshots"
DRAFT = "draft" in ARGS
FINISHES = (("basic-white", "basic", 0), ("basic-black", "basic", 1),
            ("pro-ivory", "pro", 0), ("pro-graphite", "pro", 1))
VIEW = Vector((-.91, -1, .50)).normalized()


def select_variant(source, target, variant):
    blob = source.read_bytes()
    size = struct.unpack_from("<I", blob, 12)[0]
    doc = json.loads(blob[20:20 + size])
    for mesh in doc["meshes"]:
        for primitive in mesh["primitives"]:
            mappings = primitive.get("extensions", {}).get("KHR_materials_variants", {}).get("mappings", [])
            for mapping in mappings:
                if variant in mapping["variants"]:
                    primitive["material"] = mapping["material"]
    doc.pop("animations", None)
    metadata = json.dumps(doc, separators=(",", ":")).encode()
    metadata += b" " * (-len(metadata) % 4)
    binary_chunk = blob[20 + size:]
    target.write_bytes(struct.pack("<4sIIII", b"glTF", 2, 20 + len(metadata) + len(binary_chunk),
                                   len(metadata), 0x4E4F534A) + metadata + binary_chunk)


def simple_material(name, color, roughness, metallic=0, coat=0):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = next(node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Coat Weight"].default_value = coat
    shader.inputs["Coat Roughness"].default_value = .18
    return material


def satin_material(name, ivory):
    color = (.75, .692, .61) if ivory else (.012, .013, .014)
    material = simple_material(name, color, .44, coat=.11 if ivory else .052)
    tree = material.node_tree
    shader = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Specular IOR Level"].default_value = .48 if ivory else .25
    bevel = tree.nodes.new("ShaderNodeBevel")
    bevel.samples = 4
    bevel.inputs["Radius"].default_value = .00058
    texture = tree.nodes.new("ShaderNodeTexNoise")
    texture.inputs["Scale"].default_value = 9500
    texture.inputs["Detail"].default_value = 1.9
    position = tree.nodes.new("ShaderNodeNewGeometry")
    tree.links.new(position.outputs["Position"], texture.inputs["Vector"])
    roughness = tree.nodes.new("ShaderNodeMapRange")
    roughness.inputs["To Min"].default_value = .365 if ivory else .39
    roughness.inputs["To Max"].default_value = .515 if ivory else .55
    bump = tree.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = .27 if ivory else .34
    bump.inputs["Distance"].default_value = .000037
    tree.links.new(texture.outputs["Fac"], roughness.inputs["Value"])
    tree.links.new(roughness.outputs["Result"], shader.inputs["Roughness"])
    tree.links.new(texture.outputs["Fac"], bump.inputs["Height"])
    tree.links.new(bevel.outputs["Normal"], bump.inputs["Normal"])
    tree.links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    return material


def soften_packshot_edges(obj):
    data = obj.data
    mesh = bmesh.new()
    mesh.from_mesh(data)
    bmesh.ops.remove_doubles(mesh, verts=list(mesh.verts), dist=.000001)
    bmesh.ops.dissolve_limit(mesh, verts=list(mesh.verts), edges=list(mesh.edges),
                            angle_limit=math.radians(.65), delimit={"MATERIAL"})
    mesh.to_mesh(data)
    mesh.free()
    data.update()
    data.set_sharp_from_angle(angle=math.radians(28))
    for polygon in data.polygons:
        polygon.use_smooth = True
    bevel = obj.modifiers.new("Product-photo edge radii", "BEVEL")
    bevel.width, bevel.segments = .00048, 4
    bevel.limit_method, bevel.angle_limit = "ANGLE", math.radians(28)
    bevel.harden_normals = True


def materialize_surfaces(meshes, family, variant):
    surfaces = {}
    for obj in meshes:
        if family == "basic" and obj.name.startswith(("01_Outer_Housing_and_Socket", "06_Exterior_Cover")):
            soften_packshot_edges(obj)
        if family == "basic" and obj.name.startswith(("05_Button_Face", "05_Button_Metal_Body", "05_Power_Mark")):
            for vertex in obj.data.vertices:
                if vertex.co.x < 0:
                    vertex.co.x *= .51
            if obj.name.startswith("05_Power_Mark"):
                color = (.12, .112, .102) if variant == 0 else (.016, .017, .018)
                obj.data.materials[0] = simple_material("Engraved side control mark", color, .47, .14)
            else:
                color = (.50, .459, .396) if variant == 0 else (.038, .038, .039)
                obj.data.materials[0] = simple_material("Low profile satin side control", color, .43, .31, .065)
            continue
        for slot in obj.material_slots:
            old = slot.material
            if old is None:
                continue
            name = old.name
            finish = None
            if name.startswith("Satin Ivory") or "Oyster Ivory" in name:
                finish = "Ivory"
            elif name.startswith("Satin Graphite") or "Carbon Graphite" in name:
                finish = "Graphite"
            if finish:
                if finish not in surfaces:
                    surfaces[finish] = satin_material(f"Fine satin · {finish}", finish == "Ivory")
                slot.material = surfaces[finish]
            elif "Satin Metal Controls" in name or "Brushed Silver" in name:
                if "Silver" not in surfaces:
                    surfaces["Silver"] = simple_material("Machined satin stainless steel", (.42, .40, .37), .294, .92, .08)
                slot.material = surfaces["Silver"]


def rounded_points(width, height, radius, x, z, y):
    points = []
    for cx, cz, a in ((width/2-radius, height/2-radius, 0),
                      (-width/2+radius, height/2-radius, 90),
                      (-width/2+radius, -height/2+radius, 180),
                      (width/2-radius, -height/2+radius, 270)):
        for i in range(9):
            angle = math.radians(a + 90*i/8)
            points.append((x+cx+radius*math.cos(angle), y, z+cz+radius*math.sin(angle)))
    return points


def make_display():
    # An appearance-only lens cover following the original Basic aperture.
    center_z = .07154
    frame = simple_material("Polished graphite · screen rim", (.018, .017, .016), .255, .15, .22)
    glass = simple_material("Deep smoked OLED glass", (.0015, .0017, .002), .092, 0, .035)
    glass_shader = next(node for node in glass.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    glass_shader.inputs["Specular IOR Level"].default_value = .20
    loops = [
        rounded_points(.02755, .01935, .00090, 0, center_z, -.02282),
        rounded_points(.02705, .01885, .00077, 0, center_z, -.02322),
        rounded_points(.02587, .01767, .00055, 0, center_z, -.02326),
        rounded_points(.02554, .01734, .00049, 0, center_z, -.02302),
    ]
    count = len(loops[0])
    faces = [(j*count+i, j*count+(i+1)%count, (j+1)*count+(i+1)%count, (j+1)*count+i)
             for j in range(len(loops)-1) for i in range(count)]
    faces.append(tuple(range((len(loops)-1)*count, len(loops)*count)))
    mesh = bpy.data.meshes.new("Radiused OLED rim and glass")
    mesh.from_pydata([p for loop in loops for p in loop], [], faces)
    mesh.update()
    obj = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(frame)
    mesh.materials.append(glass)
    mesh.polygons[-1].material_index = 1
    return obj


def load_product(family, variant, shift=Vector((0, 0, 0))):
    before = set(bpy.data.objects)
    with tempfile.TemporaryDirectory(prefix="sitas-cycles-") as folder:
        path = Path(folder) / "shot.glb"
        select_variant(ROOT / "assets" / f"{family}-studio.glb", path, variant)
        assert "FINISHED" in bpy.ops.import_scene.gltf(filepath=str(path))
    imported = [obj for obj in bpy.data.objects if obj not in before]
    meshes = [obj for obj in imported if obj.type == "MESH"]
    for obj in tuple(meshes):
        if "Detached Optical Adapter Ring" in obj.name or (family == "basic" and "OLED_Display_Glass" in obj.name):
            meshes.remove(obj)
            imported.remove(obj)
            bpy.data.objects.remove(obj, do_unlink=True)
    materialize_surfaces(meshes, family, variant)
    for obj in imported:
        if obj.parent is None:
            obj.location += shift
    if family == "basic":
        display = make_display()
        display.location = shift
        meshes.append(display)
    bpy.context.view_layer.update()
    return meshes


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 13 if DRAFT else 44
    scene.cycles.adaptive_threshold = .055 if DRAFT else .027
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 7
    scene.cycles.glossy_bounces = 5
    scene.cycles.diffuse_bounces = 4
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = -2.46
    world = bpy.data.worlds.new("Neutral studio bounce")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (.55, .52, .48, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = .24
    scene.world = world
    return scene


def point_at(obj, target, roll=0):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat("-Z", "Y").to_euler()
    if roll:
        obj.rotation_euler.rotate_axis("Z", roll)


def area(name, pos, target, energy, color, width, height, roll=0):
    light = bpy.data.lights.new(name, "AREA")
    light.shape = "RECTANGLE"
    light.size, light.size_y = width, height
    light.color, light.energy = color, energy
    obj = bpy.data.objects.new(name, light)
    bpy.context.collection.objects.link(obj)
    obj.location = pos
    point_at(obj, target, roll)
    return obj


def light_scene(target):
    area("Large silk key", (-.146, -.125, .178), target, 7.2, (1, .96, .91), .105, .208)
    area("White fill card", (.147, -.100, .117), target, 1.6, (1, .98, .94), .185, .125)
    area("Soft rim", (-.038, .144, .163), target, 6.7, (1, .95, .89), .082, .166)
    area("Low silver bounce", (.008, -.127, .019), target, .55, (1, .96, .93), .09, .052)


def mesh_points(meshes):
    points = []
    for obj in meshes:
        points.extend(obj.matrix_world @ vertex.co for vertex in obj.data.vertices)
    return points


def camera(scene, points, fill):
    minimum = Vector(tuple(min(p[i] for p in points) for i in range(3)))
    maximum = Vector(tuple(max(p[i] for p in points) for i in range(3)))
    target = (minimum+maximum)*.5
    data = bpy.data.cameras.new("85mm product camera")
    data.lens = 85
    data.clip_start = .003
    obj = bpy.data.objects.new(data.name, data)
    bpy.context.collection.objects.link(obj)
    scene.camera = obj
    obj.location = target + VIEW * .27
    point_at(obj, target)
    bpy.context.view_layer.update()
    projected = [world_to_camera_view(scene, obj, point) for point in points]
    span = max((max(p.x for p in projected)-min(p.x for p in projected)),
               (max(p.y for p in projected)-min(p.y for p in projected)))
    obj.location = target + VIEW * (.27 * span / fill)
    point_at(obj, target)
    bpy.context.view_layer.update()
    projected = [world_to_camera_view(scene, obj, point) for point in points]
    data.shift_x = (max(p.x for p in projected) + min(p.x for p in projected))/2-.5
    data.shift_y = ((max(p.y for p in projected) + min(p.y for p in projected))/2-.5)*scene.render.resolution_y/scene.render.resolution_x
    bpy.context.view_layer.update()
    return obj, target


def glass_reflection(camera_obj, center, yaw=0):
    center = Vector(center)
    view = (camera_obj.location-center).normalized()
    direction = -view.reflect(Vector((0, -1, 0)))
    panel = center + direction*.164 + Vector((.013, 0, .010))
    area("Angled diffusion reflected in OLED", panel, center, .077, (1, .97, .94), .045, .023, math.radians(-36)+yaw)


def output(scene, stem, alpha, points=None):
    render = scene.render
    render.film_transparent = alpha
    render.image_settings.file_format = "PNG"
    render.image_settings.color_mode = "RGBA" if alpha else "RGB"
    render.use_border = points is not None
    if points:
        projected = [world_to_camera_view(scene, scene.camera, point) for point in points]
        render.use_crop_to_border = True
        render.border_min_x = max(0, min(p.x for p in projected)-.012)
        render.border_max_x = min(1, max(p.x for p in projected)+.012)
        render.border_min_y = max(0, min(p.y for p in projected)-.010)
        render.border_max_y = min(1, max(p.y for p in projected)+.010)
    path = OUT / f"{stem}.png"
    render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    assert path.is_file()
    with path.open("rb") as file:
        width, height = struct.unpack(">II", file.read(24)[16:24])
    print(f"PACKSHOT {path} {width}x{height}", flush=True)
    return [width, height]


def portrait(stem, family, variant):
    scene = reset_scene()
    scene.render.resolution_x = 550 if DRAFT else 900
    scene.render.resolution_y = 800 if DRAFT else 1350
    meshes = load_product(family, variant)
    points = mesh_points(meshes)
    camera_obj, target = camera(scene, points, .86)
    light_scene(target)
    glass_reflection(camera_obj, (0, -.023, .0715 if family == "basic" else .0705))
    return output(scene, stem, True, points)


def basic_pair():
    scene = reset_scene()
    scene.render.resolution_x = 950 if DRAFT else 2080
    scene.render.resolution_y = 520 if DRAFT else 1100
    across = Vector((-VIEW.y, VIEW.x, 0)).normalized()
    shifts = (-across*.038, across*.038)
    meshes = load_product("basic", 0, shifts[0]) + load_product("basic", 1, shifts[1])
    points = mesh_points(meshes)
    camera_obj, target = camera(scene, points, .86)
    light_scene(target)
    for shift in shifts:
        glass_reflection(camera_obj, Vector((0, -.023, .0715))+shift)
    bpy.ops.mesh.primitive_plane_add(size=3, location=(0, 0, min(p.z for p in points)-.00025))
    floor = bpy.context.object
    floor.name = "Warm grey matte studio sweep"
    paper=simple_material("Warm paper backdrop", (.43, .406, .385), .82)
    surface=next(node for node in paper.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    surface.inputs["Emission Color"].default_value = (.40, .365, .346, 1)
    surface.inputs["Emission Strength"].default_value = 1.32
    floor.data.materials.append(paper)
    scene.render.filepath = "//SITAS-Basic-Pair.png"
    if not DRAFT:
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "SITAS-Basic-Photography.blend"), compress=True)
    return output(scene, "SITAS-Basic-Pair", False)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    requested = set(ARGS[1:]) - {"draft"}
    sizes = {key: portrait(key, family, variant) for key, family, variant in FINISHES if not requested or key in requested}
    if not requested or "pair" in requested:
        sizes["SITAS-Basic-Pair"] = basic_pair()
    (OUT / "sizes.json").write_text(json.dumps(sizes, indent=2)+"\n")
