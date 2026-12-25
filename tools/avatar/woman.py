from px import *

#                    line       deep       shade      mid        base       light      gleam
material('skin',  '#3c1424', '#7c3444', '#a85458', '#cb7c68', '#e6a582', '#f6c8a0', '#ffe6c6')
material('hair',  '#1a0618', '#3c0a2a', '#641232', '#8e1c38', '#bc3038', '#e45a40', '#ffa468')
material('white', '#241830', '#5a4a66', '#90809c', '#c2b4c4', '#eee6e4', '#fbf8f4', '#ffffff')
material('iris',  '#08140e', '#0e3026', '#14533a', '#1f7a48', '#34a854', '#7cd668', '#d4ffb0')
material('lip',   '#3c0c1c', '#701a2e', '#982c3c', '#b8444a', '#d46260', '#ee8c7c', '#ffc4ae')
material('cloth', '#0a0a22', '#121438', '#1a2254', '#263674', '#344e96', '#5276b8', '#86aad8')
material('linen', '#2c1c2c', '#64485c', '#90707a', '#bea09a', '#e4d0b8', '#f8ecd4', '#ffffff')
material('gold',  '#341006', '#6e2a0a', '#a04e10', '#c87a18', '#eaa82a', '#ffd45c', '#fff2b4')

def build():
    L = {}
    def layer(n):
        L[n] = Layer(n); return L[n]

    # ============ hair behind: locks blown back to the left ============
    b = layer('hair_back')
    b.put(mask('M104 24 C70 22 50 48 50 80 C50 104 44 124 40 150 C50 168 74 172 92 150 L92 100 L140 100 C146 130 150 152 166 162 C168 134 154 118 154 94 C158 54 138 26 104 24 Z'), 'hair', SHADE)
    for d, w0, wm, w1 in [
        ('M80 44 C46 60 56 100 36 124 C22 142 6 142 2 158', 12, 24, 1),
        ('M72 66 C50 92 62 124 44 150 C32 168 14 170 12 190', 12, 22, 1),
        ('M80 84 C62 112 80 140 64 164 C52 182 34 182 32 204', 12, 24, 1),
        ('M92 104 C78 128 92 152 82 172 C76 186 60 192 60 214', 10, 20, 1),
        ('M132 64 C150 92 136 116 156 140 C166 152 180 150 184 164', 10, 20, 1),
        ('M128 92 C142 118 132 140 148 160 C156 172 154 186 166 196', 10, 17, 1),
    ]:
        lock(b, 'hair', 'M' + d[1:], w0, wm, w1, MID, hi=(.3, .72), strands=2)
    for d, w0, wm, w1 in [
        ('M62 90 C40 108 34 96 14 106', 6, 9, 1),
        ('M60 128 C44 150 48 166 26 180', 5, 9, 1),
        ('M148 122 C158 138 172 132 188 138', 4, 7, 1),
    ]:
        lock(b, 'hair', d, w0, wm, w1, MID, hi=(.2, .7), strands=0)

    # ============ body, turned with the head ============
    body = layer('body')
    # far arm
    body.shape('M150 166 C168 168 178 180 180 196 C181 208 182 220 184 232 C187 242 188 252 188 262 L170 262 C168 246 162 232 156 218 C152 206 148 194 144 184 Z', 'skin', MID)
    body.on(mask('M168 172 C176 186 172 204 176 224 C180 240 180 252 180 262 L194 262 L194 170 Z'), SHADE)
    # neck and chest
    body.shape('M84 102 C86 122 86 136 82 150 C76 160 62 162 52 168 C48 184 56 204 66 224 C74 238 76 250 76 262 L150 262 C150 250 156 240 162 226 C166 210 164 196 170 182 C166 170 156 166 144 162 C132 158 124 152 122 142 L122 116 Z', 'skin', BASE)
    body.on(mask('M84 108 C96 128 108 136 122 134 L122 146 C110 150 94 138 84 126 Z'), SHADE)
    body.on(mask('M86 112 C96 126 108 133 122 130 L122 136 C108 142 96 134 86 122 Z'), DEEP)
    body.on(mask('M84 126 C94 138 110 150 122 146 C122 154 114 158 108 154 C98 148 90 140 84 134 Z'), MID)
    body.on(stroke('M89 130 C96 144 103 156 111 168', 2, 2, 5), MID)               # the long muscle of the neck
    body.on(stroke('M86 134 C92 146 98 156 106 166', 1, 1, 2), LIGHT)
    body.on(stroke('M109 170 C96 171 80 164 62 169', 1, 1, 3), MID)                 # collar bones
    body.on(stroke('M106 168 C96 168 84 163 70 166', 1, 1, 2), LIGHT)
    body.on(stroke('M116 170 C128 169 138 162 156 167', 1, 1, 3), MID)
    body.on(stroke('M118 167 C128 166 136 161 146 162', 1, 1, 2), LIGHT)
    body.on(mask('M109 164 C112 170 114 170 116 165 C115 174 111 176 109 164 Z'), MID)
    body.on(mask('M140 162 C152 170 162 176 166 184 L160 224 L146 224 C152 200 152 182 140 162 Z'), MID)

    # ============ vest and linen ============
    top = layer('top')
    top.shape('M84 178 C92 196 104 208 114 214 C122 204 130 190 134 176 L150 186 C162 198 170 214 166 228 C162 240 152 244 150 250 L150 262 L76 262 C76 254 72 246 66 240 C58 230 58 214 66 196 Z', 'linen', BASE)
    top.on(mask('M84 178 C92 196 104 208 114 214 L108 218 C96 210 88 196 80 184 Z'), LIGHT)
    top.on(mask('M72 204 C78 198 88 198 94 204 C86 204 80 208 76 216 C72 216 70 210 72 204 Z'), LIGHT)
    top.on(mask('M126 206 C132 200 142 198 148 202 C140 204 134 210 132 218 C128 218 126 212 126 206 Z'), LIGHT)
    top.on(mask('M66 226 C74 240 92 244 104 234 C108 228 110 220 112 214 C114 224 118 236 132 240 C146 244 160 236 166 224 C166 240 152 246 146 252 L146 262 L80 262 C78 252 68 244 66 226 Z'), MID)
    top.on(mask('M72 238 C82 248 96 246 106 236 C104 246 96 252 86 252 C80 250 74 244 72 238 Z'), SHADE)
    top.on(mask('M116 234 C126 246 144 248 158 236 C154 248 140 254 130 252 C122 248 118 242 116 234 Z'), SHADE)
    top.on(mask('M160 204 C168 216 166 232 152 242 C160 230 162 216 156 202 Z'), SHADE)
    top.on(stroke('M112 214 C111 224 111 232 108 240', 1, 1, 2.4), SHADE)
    top.on(stroke('M88 254 C96 252 100 256 104 262', 1), MID)
    top.on(stroke('M134 254 C130 256 126 258 124 262', 1), MID)
    top.shape('M62 166 C68 165 76 167 80 170 C86 190 96 208 98 222 C92 232 88 246 86 262 L68 262 C68 250 62 242 58 232 C50 214 50 190 52 172 Z', 'cloth', MID)
    top.shape('M140 166 C150 166 162 170 168 180 C162 192 168 208 168 222 C166 238 154 246 152 262 L132 262 C134 244 134 232 130 220 C136 206 139 186 140 166 Z', 'cloth', SHADE)
    top.on(mask('M56 172 C60 168 66 168 72 170 C66 178 64 192 66 208 C60 196 56 184 56 172 Z'), BASE)
    top.on(mask('M57 173 C59 170 63 170 66 171 C61 178 60 186 61 194 C58 188 57 180 57 173 Z'), LIGHT)
    top.on(mask('M70 184 C80 196 90 208 98 222 C92 232 88 246 86 262 L78 262 C80 244 86 228 88 218 C82 204 76 196 70 184 Z'), SHADE)
    top.on(mask('M154 172 C162 184 156 204 162 220 C162 236 148 246 146 262 L180 262 L180 172 Z'), DEEP)
    top.on(stroke('M60 218 C68 230 76 240 78 262', 1, 1, 2), DEEP)
    for d in ['M80 170 C86 190 96 208 98 222 C92 232 88 246 86 262', 'M140 166 C138 186 134 204 130 220 C134 234 134 248 132 262']:
        top.on(stroke(d, 4.6), BASE, 'gold'); top.on(stroke(d, 1.4), LIGHT)
    # collar standing
    top.shape('M82 146 C80 154 72 162 60 167 C68 172 78 176 86 186 C90 176 92 168 96 164 C90 160 85 154 82 146 Z', 'cloth', MID)
    top.on(mask('M82 150 C78 158 72 163 64 166 C70 167 76 168 80 170 C84 164 84 156 82 150 Z'), BASE)
    top.shape('M123 144 C126 154 134 160 146 164 C138 170 132 176 130 186 C124 176 122 170 118 164 C122 158 123 150 123 144 Z', 'cloth', SHADE)
    for d in ['M82 147 C85 156 90 161 96 165 C92 170 90 178 86 186', 'M123 145 C123 154 121 160 118 165 C122 170 126 178 130 186']:
        top.on(stroke(d, 2.6), LIGHT, 'gold')

    # ============ near arm: shoulder, deltoid, upper arm ============
    a = layer('arm')
    a.shape('M70 164 C52 162 34 170 28 186 C23 198 24 210 20 224 C18 238 15 250 14 262 L42 262 C46 248 50 236 54 224 C56 214 60 206 64 198 C70 186 76 170 70 164 Z', 'skin', BASE)
    a.on(mask('M70 170 C68 184 58 196 54 208 C52 214 50 222 46 236 C42 248 40 256 40 262 L76 262 L76 166 Z'), MID)
    a.on(mask('M68 182 C62 192 56 200 54 210 C52 220 46 236 42 262 L68 262 Z'), SHADE)
    a.on(mask('M33 184 C36 175 44 170 54 168 C46 173 40 180 38 190 C36 196 33 200 31 202 C30 196 31 190 33 184 Z'), LIGHT)
    a.on(mask('M37 178 C40 174 44 172 48 171 C44 175 41 179 40 184 C38 185 36 182 37 178 Z'), GLEAM)
    a.on(stroke('M62 180 C56 194 46 202 38 204', 1, 1, 3), MID)          # where the shoulder muscle ends
    a.on(stroke('M40 206 C36 212 35 218 35 224', 1, 1, 2), LIGHT)

    # ============ head ============
    h = layer('head')
    h.shape('M77 78 C66 72 63 86 68 94 C71 101 76 106 82 104 Z', 'skin', MID)
    h.on(stroke('M75 82 C68 82 69 92 74 96', 1.6, 1, 2), SHADE)
    h.on(stroke('M72 88 C73 92 76 94 77 98', 1, 1, 2), DEEP)
    h.shape('M106 36 C86 36 73 52 73 74 C73 90 76 102 82 110 C90 116 100 125 110 130 C114 132 119 131 123 128 C130 122 137 114 140 104 C143 96 141 90 139 86 C139 80 142 72 141 64 C139 46 126 36 106 36 Z', 'skin', BASE)
    # planes of the face
    h.on(mask('M73 70 C76 88 80 102 90 112 C98 120 104 126 112 130 L104 132 C92 124 80 114 76 100 L72 80 Z'), MID)
    h.on(mask('M74 84 C76 98 82 108 92 116 C98 122 104 127 110 130 C100 128 88 119 81 110 C77 102 75 94 74 84 Z'), SHADE)
    h.on(mask('M138 84 C135 88 137 94 135 101 C132 111 127 120 120 127 C128 125 136 116 140 105 C142 97 141 91 138 84 Z'), MID)
    h.on(mask('M140 92 C141 100 137 112 130 121 C137 117 142 106 142 97 Z'), SHADE)
    h.on(mask('M84 76 C90 72 102 72 110 78 C102 76 92 77 86 82 Z'), MID)        # eye sockets
    h.on(mask('M118 79 C122 74 132 72 138 76 C132 76 124 78 121 83 Z'), MID)
    h.on(mask('M111 80 C114 84 115 92 118 98 C113 96 110 88 111 80 Z'), MID)    # side of the nose bridge
    h.on(mask('M84 98 C90 94 100 95 104 99 C100 103 90 104 85 102 Z'), LIGHT)   # cheekbone
    h.on(mask('M87 99 C91 97 97 97 100 99 C96 101 91 101 87 99 Z'), GLEAM)
    h.on(mask('M118 60 C126 60 133 64 136 70 C128 67 122 66 116 67 Z'), LIGHT)
    h.on(mask('M112 124 C115 122 120 122 122 124 C120 127 115 127 112 124 Z'), LIGHT)   # chin
    h.on(stroke('M112 120 C116 121 120 121 123 119', 1.4), MID)

    k = {'k': ('hair', LINE), 'd': ('hair', DEEP), 'e': ('hair', SHADE), 'w': ('white', LIGHT), 's': ('white', MID), 'z': ('white', SHADE),
         'G': ('iris', DEEP), 'g': ('iris', MID), 'i': ('iris', BASE), 'l': ('iris', LIGHT), 't': ('iris', GLEAM), 'p': ('iris', LINE), 'W': ('white', GLEAM),
         'm': ('skin', MID), 'n': ('skin', SHADE), 'o': ('skin', DEEP), 'h': ('skin', LIGHT), 'H': ('skin', GLEAM), 'b': ('skin', BASE),
         'R': ('lip', BASE), 'r': ('lip', MID), 'D': ('lip', DEEP), 'S': ('lip', SHADE), 'P': ('lip', LIGHT), 'Q': ('lip', GLEAM)}
    f = layer('eyes')
    f.grid(87, 79, [
        '........kkkkkkkkk....',
        '.....kkkkkkkkkkkkkk..',
        '...kkkkkkkkkkkkkkkkk.',
        'k.kkkkzGGpppppGkkkkk.',
        '.kkkzwsGpppppppGszk..',
        'k.kwwwsgpWWppppgswz..',
        '...zwwsgpWWppppgsww..',
        '....swwgipppppiiswz..',
        '....zswgiilllliiwz...',
        '.....zzsGlttttlGz....',
        '......ooommmmmoo.....'], k)
    f.grid(120, 79, [
        '....kkkkkkk....',
        '..kkkkkkkkkkk..',
        '.kkkkkkkkkkkkk.',
        'kkkzGpppppGkkkk',
        'kszGpppppppGk.k',
        '.wsgpWWppppgs..',
        '.wsgpWWppppg...',
        '..wgipppppiz...',
        '..sgillllliz...',
        '...zGlttlGz....',
        '....oommmo.....'], k)
    f.grid(91, 75, ['...nnnnnnnnnnnn.', 'nnn............n'], k)        # the fold of the lid
    f.grid(122, 75, ['.nnnnnnnn..', 'n.......nn.'], k)
    br = layer('brows')
    br.shape('M86 73 C90 67 100 65 112 71 L111 74 C101 70 94 70 86 73 Z', 'hair', SHADE, line=False)
    br.on(stroke('M92 69 C99 67 105 68 111 72', 1.6, 1, 2), DEEP)
    br.shape('M121 72 C126 66 133 65 141 68 L140 70 C133 68 127 69 122 75 Z', 'hair', SHADE, line=False)
    br.on(stroke('M122 72 C128 67 133 66 139 68', 1, 1, 2), DEEP)

    n = layer('nose')
    n.grid(114, 86, [
        'mm..........',
        '.mm.........',
        '..m.........',
        '..mm........',
        '...m.h......',
        '...mm.h.....',
        '....m.h.....',
        '....mm.h....',
        '.....mm.h...',
        '......mm.h..',
        '......mmHHh.',
        '.......mhHn.',
        '..mm....nnn.',
        '.nnnnnnnno..',
        '..oonnoo....',
        '....mm......'], k)
    mo = layer('mouth')
    mo.grid(105, 108, [
        '.........mm...........',
        '.....rrr.rrr..........',
        '...rrSSSrSSSrr......o.',
        'o.rSSSSSSSSSSSrr..oo..',
        '.oDDDDDDDDDDDDDDDDo...',
        '...SRRPPQQPPRRRS......',
        '....SRRPPPPRRRS.......',
        '......SrrrrrS.........',
        '.......mmmmm..........',
        '......nnnnnnn.........'], k)
    mk = layer('marks')
    mk.grid(88, 97, ['..n...n...', 'n...n...n.', '..........', '.....n....'], k)

    # ============ hair over the face ============
    fr = layer('hair_front')
    fr.put(mask('M106 26 C86 24 68 40 66 68 C70 62 76 50 90 44 C100 38 108 36 110 34 C118 36 130 44 138 58 L144 70 C146 46 130 28 106 26 Z'), 'hair', MID)
    locks = [
        # the back of the crown, under the others
        ('M108 34 C86 24 62 40 62 70 C62 84 58 92 50 98', 10, 20, 1, MID, (.15, .6), 2),
        # the sweep on the near side, from the parting over the temple and down past the shoulder
        ('M112 33 C88 34 70 52 72 76 C74 96 62 106 52 118 C40 134 46 150 34 162', 6, 19, 1, BASE, (.1, .55), 2),
        ('M106 38 C88 46 80 60 80 76 C80 94 74 104 68 114 C60 128 68 142 60 156', 5, 12, 1, BASE, (.12, .6), 1),
        # fringe falling across the forehead
        ('M112 32 C100 40 90 50 86 66 C85 70 82 76 76 80', 4, 12, 1, BASE, (.1, .7), 1),
        ('M113 33 C112 44 104 52 99 62 C97 65 95 67 92 68', 4, 9, .6, BASE, (.2, .7), 0),
        # the far side
        ('M110 33 C128 30 142 44 142 66 C142 82 148 92 146 108 C144 124 154 136 150 150 C148 160 138 164 138 174', 6, 17, 1, BASE, (.08, .5), 2),
        ('M113 34 C126 40 134 50 137 64 C139 74 137 80 141 90', 4, 10, 1, BASE, (.1, .7), 1),
        ('M140 74 C152 94 144 108 156 122 C162 130 170 128 172 134', 5, 9, 1, MID, (.2, .7), 1),
        # the lock that passes in front of the ear
        ('M86 54 C76 70 82 92 74 110 C68 122 72 132 66 140', 3, 8, .6, BASE, (.15, .65), 0),
        # top of the head
        ('M114 33 C98 18 70 28 62 52', 4, 13, 1, BASE, (.15, .7), 1),
        ('M112 32 C122 22 140 30 146 52', 3, 10, 1, BASE, (.15, .65), 0),
    ]
    for d, w0, wm, w1, tone, hi, st in locks:
        lock(fr, 'hair', d, w0, wm, w1, tone, hi=hi, strands=st)
    for d, w0, wm, w1 in [('M104 27 C92 14 76 18 68 26', 1, 3.4, .5), ('M64 76 C56 92 44 90 36 100', 1.5, 4, .5), ('M148 104 C156 110 164 108 168 100', 1, 3, .5)]:
        lock(fr, 'hair', d, w0, wm, w1, MID, hi=None, strands=0, edge=False)

    # ============ what throws a shadow on what ============
    hairm = fr.m >= 0
    face = h.m >= 0
    for (dx, dy) in ((3, 5),):
        cast = shift(hairm, dx, dy) & ~hairm
        for lay in (h, f):
            sk = np.isin(lay.m, [MATS.index('skin')])
            lay.t[cast & sk & (lay.t >= BASE)] = MID
            lay.t[shift(hairm, 2, 3) & ~hairm & sk & (lay.t >= MID)] = SHADE
        for lay in (body, a, top):
            c2 = shift(hairm, 4, 8) & ~hairm & (lay.m >= 0)
            lay.t[c2] = np.maximum(lay.t[c2] - 1, DEEP)
    c3 = shift(a.m >= 0, 4, 2) & (top.m >= 0)
    top.t[c3] = np.maximum(top.t[c3] - 1, DEEP)

    for l in L.values(): l.clean()
    return L

ORDER = ['hair_back', 'body', 'top', 'arm', 'head', 'marks', 'nose', 'mouth', 'eyes', 'hair_front', 'brows']
