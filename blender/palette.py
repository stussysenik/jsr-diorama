PALETTE = {
    "sun":     (1.00, 0.77, 0.24, 1),
    "orange":  (1.00, 0.48, 0.16, 1),
    "pink":    (1.00, 0.24, 0.50, 1),
    "cyan":    (0.13, 0.82, 0.88, 1),
    "lime":    (0.66, 0.88, 0.05, 1),
    "navy":    (0.17, 0.13, 0.25, 1),
    "cream":   (1.00, 0.96, 0.88, 1),
}

def mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = PALETTE[name]
    bsdf.inputs["Roughness"].default_value = 1.0
    return m

def paint(obj, name):
    obj.data.materials.append(mat(name))
