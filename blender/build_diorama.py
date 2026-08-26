import bpy, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
exec(open(os.path.join(HERE, "palette.py")).read())

OUT_DIR = os.path.join(HERE, "..", "public")
os.makedirs(OUT_DIR, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


COLLIDERS = []


def box(name, loc, size, color):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    paint(o, color)
    if name != "ground":
        COLLIDERS.append({"type": "box",
                          "min": [loc[0]-size[0]/2, loc[2]-size[2]/2, -(loc[1]+size[1]/2)],
                          "max": [loc[0]+size[0]/2, loc[2]+size[2]/2, -(loc[1]-size[1]/2)]})
    return o


def wedge(name, loc, w, d, h, color):
    verts = [(0,0,0),(w,0,0),(w,d,0),(0,d,0),
             (0,d,h),(w,d,h)]
    faces = [(3,2,1,0),(0,1,5,4),(4,5,2,3),(0,4,3),(1,2,5)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, me)
    o.location = loc
    scene.collection.objects.link(o)
    paint(o, color)
    return o


def rail(name, points, color="navy"):
    cu = bpy.data.curves.new(name, type="CURVE")
    cu.dimensions = "3D"
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for i, p in enumerate(points):
        sp.points[i].co = (*p, 1)
    cu.bevel_depth = 0.07
    cu.bevel_resolution = 4
    o = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(o)
    paint(o, color)
    return [list(p) for p in points]


box("ground", (0, 6, -0.5), (46, 44, 1), "cream")

box("bldg_a", (-13, 12, 6), (9, 7, 12), "sun")
box("a_stripe", (-13, 8.4, 7), (9.3, 0.4, 1.2), "pink")
box("a_roof", (-13, 12, 12.3), (9.6, 7.6, 0.6), "cream")

box("bldg_b", (11, 13, 8), (8, 8, 16), "navy")
box("b_ledges", (11, 13, 10.2), (8.6, 8.6, 0.5), "cyan")
box("b_roof", (11, 13, 16.3), (8.6, 8.6, 0.6), "cream")

box("tower_legs", (11, 13, 18.2), (3.4, 3.4, 3.4), "orange")
cyl = bpy.ops.mesh.primitive_cylinder_add(location=(11, 13, 20.6), radius=1.6, depth=2.4)
paint(bpy.context.active_object, "lime")

box("bldg_c", (14, -1, 4.5), (6, 9, 9), "orange")
box("c_stripe", (10.8, -1, 6), (0.4, 9.3, 1.0), "cyan")

box("tagwall", (-4, 17.5, 3), (22, 1, 6), "cream")
box("tagwall_top", (-4, 17.5, 6.2), (22.6, 1.6, 0.5), "pink")
box("tagwall_base", (-4, 16.8, 0.35), (22.4, 0.6, 0.7), "navy")

box("billboard_posts_l", (14, -4.4, 6.5), (0.4, 0.4, 4), "navy")
box("billboard_posts_r", (14, 2.4, 6.5), (0.4, 0.4, 4), "navy")
box("billboard", (14, -1, 9.2), (0.5, 7.6, 3.4), "pink")
box("billboard_frame", (14, -1, 7.4), (0.7, 8.0, 0.5), "sun")

wedge("ramp", (-6, 2, 0), 4, 6, 2.4, "cyan")
COLLIDERS.append({"type": "ramp", "x0": -6, "x1": -2, "z0": -8, "z1": -2,
                  "h": 2.4, "hi": "min"})

for i, (cx, cy, s, c) in enumerate([(-2, 6, 1.6, "lime"), (-4, 8.5, 1.3, "orange"),
                                    (2, 9, 1.4, "pink"), (5, 4, 1.2, "sun")]):
    box(f"crate{i}", (cx, cy, s / 2), (s, s, s), c)

rail_points = [
    rail("rail_main", [(-4, 7.6, 2.5), (-1.5, 6.8, 2.4), (2, 6.8, 1.6),
                       (5.5, 5.5, 1.2), (8.5, 3, 1.2)]),
    rail("rail_wall", [(-14, 15.8, 2.2), (-4, 15.8, 2.2), (5, 15.8, 2.2)]),
]

def T(p):
    return [p[0], p[2], -p[1]]


rail_points = [[T(p) for p in pts] for pts in rail_points]
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT_DIR, "diorama.glb"),
    export_format="GLB", export_apply=True,
    export_materials="EXPORT", export_yup=True)

with open(os.path.join(OUT_DIR, "rails.json"), "w") as f:
    json.dump({"rails": rail_points, "colliders": COLLIDERS}, f)

print("EXPORT_OK", os.listdir(OUT_DIR))
