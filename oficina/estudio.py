"""Fotografa um .car (STR1) em estúdio: python estudio.py arquivo.car saida.jpg [cor r,g,b] [vistas]"""
import sys, struct, math, os
import numpy as np, bpy
from mathutils import Vector
arq, saida = sys.argv[1:3]; cor = tuple(float(x) for x in sys.argv[3].split(',')) if len(sys.argv) > 3 else (.16, .17, .19)
vistas = sys.argv[4] if len(sys.argv) > 4 else 'ftld'; W, H, S = 960, 540, int(os.environ.get('AM', 20))
MAT = {0: (cor, .25, .28, 1), 1: ((.01, .013, .016), 0, .05, 1), 2: ((.012, .013, .016), 0, .2, 1), 3: ((.012, .012, .014), 0, .6, 0), 4: ((.55, .57, .6), 1, .25, 0), 5: ((.8, .81, .82), 1, .1, 0), 6: ((.018, .018, .019), 0, .75, 0), 7: ((.28, .004, .01), .1, .15, 1), 8: ((.5, .01, .02), 0, .2, 0), 9: ((1, .03, .01), 0, .3, 0), 10: ((.85, .93, 1), 0, .3, 0), 11: ((.85, .84, .79), 0, .4, 0), 12: ((.01, .06, .3), 0, .4, 0), 13: ((1, .4, .02), .1, .3, 0), 14: ((.02, .021, .023), .2, .3, 1), 15: ((.09, .1, .115), .9, .3, 0), 16: ((.6, .02, .008), .1, .3, 1), 17: ((.35, .34, .32), 1, .35, 0), 18: ((.04, .04, .04), .6, .4, 0), 19: ((.01, .011, .012), 0, .6, 0), 20: ((.3, .28, .22), 0, .6, 0), 21: ((0, .2, .05), 0, .5, 0), 22: ((.85, .86, .88), 1, .18, 0), 23: ((.012, .012, .014), .2, .28, 1)}
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
mats = {}
def material(m):
    if m in mats: return mats[m]
    c, me, ro, co = MAT.get(m, ((.5, 0, .5), 0, .5, 0)); k = bpy.data.materials.new(str(m)); k.use_nodes = True; b = k.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Metallic'].default_value = me; b.inputs['Roughness'].default_value = ro; b.inputs['Coat Weight'].default_value = co; b.inputs['Coat Roughness'].default_value = .03
    if m in (9, 10): b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = 3 if m == 10 else 1.6
    mats[m] = k; return k
b = open(arq, 'rb').read(); off, rad, rf, rear, front, tail = struct.unpack('6f', b[4:28]); p = 28; G = []
for _ in range(2):
    n, i = struct.unpack('2I', b[p:p + 8]); p += 8; a = np.frombuffer(b[p:p + n * 16], np.int16).reshape(n, 8); p += n * 16; idx = np.frombuffer(b[p:p + i * 4], np.uint32).reshape(-1, 3); p += i * 4; G.append((a, idx))
MAT['ouro'] = ((.80, .50, .10), .85, .30, 0)
def objeto(nome, a, idx, roda=False):
    P = a[:, :3] / 12000.; N = a[:, 3:6] / 32000.; me = bpy.data.meshes.new(nome); me.from_pydata(np.c_[P[:, 0], -P[:, 2], P[:, 1]].tolist(), [], idx.tolist()); ms = a[idx[:, 0], 6]; u = np.unique(ms)
    for m in u: me.materials.append(material('ouro' if roda and m == 13 else int(m)))
    me.polygons.foreach_set('material_index', np.searchsorted(u, ms).astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(idx), bool)); me.update(); nn = np.c_[N[:, 0], -N[:, 2], N[:, 1]]; me.normals_split_custom_set_from_vertices(nn.tolist()); o = bpy.data.objects.new(nome, me); sc.collection.objects.link(o); return o
objeto('corpo', *G[0]); me = None
for z, r in ((rear, rad), (front, rf)):
    for s in (-1, 1): o = objeto(f'roda{z}{s}', *G[1], True) if me is None else bpy.data.objects.new('r', me); me = o.data; sc.collection.objects.link(o) if o.name not in sc.collection.objects else None; o.location = (s * off, -z, r); o.rotation_euler = (0, 0, 0 if s > 0 else math.pi); o.scale = (1, r / rad, r / rad)
def luz(loc, alvo, tam, forca, cor=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = tam; l.energy = forca; l.color = cor; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector(alvo) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
luz((0, 0, 4.6), (0, 0, 0), (1.5, 7), 420); luz((-5.5, 0, 2.6), (0, 0, .5), (6, .8), 260); luz((5.5, 0, 2.6), (0, 0, .5), (6, .8), 260); luz((0, 7, 2.2), (0, 0, .5), (4, .8), 150); luz((0, -7, 2.2), (0, 0, .5), (4, .8), 150)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .11, .125, 1)
me = bpy.data.meshes.new('chao'); me.from_pydata([(-40, -40, 0), (40, -40, 0), (40, 40, 0), (-40, 40, 0)], [], [(0, 1, 2, 3)]); k = bpy.data.materials.new('chao'); k.use_nodes = True; q = k.node_tree.nodes['Principled BSDF']; q.inputs['Base Color'].default_value = (.06, .062, .067, 1); q.inputs['Roughness'].default_value = .35; me.materials.append(k); sc.collection.objects.link(bpy.data.objects.new('chao', me))
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
sc.render.engine = 'CYCLES'; sc.cycles.samples = S; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = .55
V = {'f': ((-3.9, 5.4, 1.35), (0, .15, .56), 50), 't': ((3.9, -5.4, 1.5), (0, -.1, .60), 50), 'l': ((-9, 0, .95), (0, 0, .62), 62), 'd': ((0, 8.2, .95), (0, 0, .62), 85), 'r': ((0, -8.2, 1.0), (0, 0, .66), 85), 'c': ((0.9, -7.2, 2.1), (0, 0, .7), 55), 'a': ((-2.2, 4.0, .8), (-.35, 1.7, .55), 60), 'b': ((2.0, -4.1, 1.0), (.3, -1.8, .7), 60)}
from PIL import Image
ims = []
for v in vistas:
    loc, alvo, lente = V[v]; co.location = loc; co.rotation_euler = (Vector(alvo) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); cam.lens = lente; sc.render.filepath = saida + '.' + v + '.png'; bpy.ops.render.render(write_still=True); ims.append(Image.open(sc.render.filepath).convert('RGB'))
col = 2 if len(ims) > 1 else 1; o = Image.new('RGB', (W * col, H * math.ceil(len(ims) / col))); [o.paste(im, (W * (i % col), H * (i // col))) for i, im in enumerate(ims)]; o.save(saida, quality=90); [os.remove(saida + '.' + v + '.png') for v in vistas]
