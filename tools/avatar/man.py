from px import *
import woman  # shares the materials: same ramps, same line rules

material('mskin', '#421820', '#8c4038', '#b86a50', '#dc9a70', '#f2bc8e')
material('mhair', '#140a10', '#2a1620', '#46242a', '#70402e', '#a86c42')
material('miris', '#140c10', '#321c14', '#5c3418', '#96602a', '#dca860')
material('stripe','#101030', '#1a1c48', '#242e66', '#34498c', '#5876bc')

def build():
    L = {}
    def layer(n):
        L[n] = Layer(n); return L[n]

    fa = layer('arm_far')
    fa.shape('M142 112 C156 114 165 126 164 142 C165 160 162 170 166 186 C171 200 172 210 170 222 C169 240 166 254 164 264 L151 264 C151 246 148 232 147 222 C143 212 142 202 143 192 C139 178 134 164 132 148 C130 132 134 118 142 112 Z', 'mskin')
    fa.on(mask('M153 142 C154 162 152 176 156 190 C160 204 162 214 160 226 C160 242 159 254 158 264 L176 264 L176 142 Z'), SHADE)
    fa.on(stroke('M143 190 C149 196 157 196 163 190', 1, 1, 2), SHADE)
    fa.shape('M150 262 L165 262 C168 270 169 278 167 286 C166 293 162 297 159 295 C157 296 154 295 154 292 C152 293 149 291 150 287 L151 281 C148 285 145 286 144 283 C143 278 147 270 150 262 Z', 'mskin')
    fa.on(mask('M161 264 L172 264 L172 298 L158 298 C163 290 164 276 161 264 Z'), SHADE)
    for d in ['M156 280 C156 285 155 290 154 292', 'M161 280 C161 286 160 291 159 294']:
        fa.on(stroke(d, 1), DEEP)

    body = layer('body')
    body.shape('M81 66 C81 80 82 90 78 98 C70 106 54 106 46 114 C44 130 54 144 60 154 C62 176 68 196 70 214 C69 232 66 250 66 270 L66 299 L136 299 C136 270 134 250 132 232 C131 214 134 196 140 176 C144 160 152 146 154 132 C156 116 146 108 134 106 C122 103 114 100 110 92 L110 74 Z', 'mskin')
    body.on(mask('M80 68 C86 80 96 90 110 89 L110 100 C100 104 88 94 80 84 Z'), DEEP)
    body.on(mask('M80 82 C88 94 100 102 110 98 L111 104 C100 110 88 102 80 90 Z'), SHADE)
    body.on(stroke('M86 92 C90 102 95 110 99 116', 1.4, 1, 3), SHADE)
    body.on(stroke('M96 117 C88 117 78 112 68 114', 1, 1, 2), SHADE)
    body.on(stroke('M104 117 C112 116 120 111 130 112', 1, 1, 2), SHADE)

    t = layer('trousers')
    t.shape('M70 226 C86 232 116 232 132 226 C136 244 139 268 140 299 L62 299 C63 270 66 246 70 226 Z', 'pants')
    t.on(mask('M118 232 C130 252 134 274 130 299 L150 299 L150 232 Z'), SHADE)
    t.on(mask('M101 256 C104 272 106 286 106 299 L96 299 C98 284 99 270 101 256 Z'), DEEP)
    t.on(mask('M72 248 C76 242 84 240 90 242 C82 250 76 260 72 278 C70 268 70 256 72 248 Z'), LIGHT)
    for d, w in [('M101 234 L101 256', 1.6), ('M80 236 C84 244 88 247 94 249', 1.4), ('M122 236 C118 244 114 247 108 249', 1.4)]:
        t.on(stroke(d, 1, 1, w), DEEP)

    sh = layer('shirt')
    torso = 'M80 100 C72 106 56 106 47 114 C42 128 52 142 60 154 C62 176 68 196 70 214 C69 220 68 224 68 228 C86 234 118 234 134 228 C133 222 132 218 132 214 C133 196 136 184 140 172 C146 160 154 144 155 130 C156 116 146 108 134 106 C124 104 116 102 111 96 C108 106 104 112 99 116 C91 114 85 108 80 100 Z'
    sleeve_n = 'M68 107 C54 107 43 116 39 130 C36 142 34 154 33 166 C42 172 54 172 62 168 C66 156 70 146 72 136 C76 124 76 110 68 107 Z'
    sleeve_f = 'M136 106 C150 108 162 116 166 130 C168 140 169 150 168 158 C160 164 150 165 142 162 C138 148 132 136 132 126 C130 116 130 108 136 106 Z'
    def stripes(layer_, area, paths):
        for d in paths:
            layer_.on(stroke(d, 6.4) & area & (layer_.t >= BASE), BASE, 'stripe')
    s_t = sh.shape(torso, 'top')
    stripes(sh, s_t, ['M36 %d Q102 %d 170 %d' % (y, y+13, y-3) for y in (124, 140, 156, 172, 188, 204, 220)])
    shade = mask('M130 104 C138 124 134 146 126 160 C122 180 124 204 126 234 L170 234 L170 100 Z') | mask('M58 148 L72 155 L94 154 L100 149 L108 154 L128 152 L142 142 L138 151 L126 159 L108 160 L100 156 L92 161 L72 161 Z') | mask('M62 196 C74 204 86 202 94 198 C84 210 72 212 66 208 Z')
    for mat, sm in (('top', 'top'), ('stripe', 'stripe')):
        sh.on(shade, SHADE, only=mat)
    sh.on(stroke('M100 128 C101 136 101 144 100 150', 1), SHADE, only='top')
    # collar
    sh.shape('M80 99 C85 108 91 113 99 117 C105 112 109 105 111 95 L115 98 C112 110 106 118 99 123 C90 119 80 110 76 102 Z', 'stripe')

    belt = layer('belt')
    belt.shape('M69 224 C86 231 116 231 133 224 L134 235 C116 242 86 242 68 235 Z', 'leather')
    belt.on(mask('M118 226 L140 224 L140 242 L116 242 Z'), SHADE)
    belt.shape('M93 227 L109 227 L109 241 L93 241 Z', 'sash')
    belt.shape('M97 231 L105 231 L105 237 L97 237 Z', 'leather', DEEP, line=False)

    a = layer('arm_near')
    a.shape('M62 112 C50 112 42 122 39 136 C36 152 37 164 33 180 C28 194 27 204 29 218 C29 236 31 252 33 266 L47 266 C49 250 54 236 56 222 C61 212 62 202 60 192 C64 180 68 168 70 154 C74 138 76 116 62 112 Z', 'mskin')
    a.on(mask('M68 136 C66 156 58 172 54 188 C56 202 52 214 50 226 C48 242 44 256 43 268 L60 268 C58 240 64 212 66 192 C72 170 76 150 74 132 Z'), SHADE)
    a.on(mask('M40 170 C36 184 32 194 32 206 C32 214 34 220 34 224 C38 210 38 186 46 174 Z'), LIGHT)
    a.on(mask('M32 230 C32 242 34 254 35 262 C39 250 39 238 39 230 Z'), LIGHT)
    a.on(stroke('M34 192 C40 198 50 198 58 190', 1, 1, 2), SHADE)
    a.on(stroke('M48 172 C50 182 49 188 46 196', 1), SHADE)
    a.on(stroke('M44 206 C42 220 40 240 41 254', 1), SHADE)
    a.shape('M33 264 L48 264 C52 268 56 274 57 280 C58 286 57 290 54 290 C51 289 51 283 49 280 C50 286 50 293 47 297 C45 299 43 298 42 296 C39 299 36 297 36 294 C33 296 30 294 31 290 C29 282 30 272 33 264 Z', 'mskin')
    for d in ['M42 280 C42 286 42 291 42 296', 'M36 281 C36 286 36 290 36 294', 'M47 280 C48 286 48 291 47 295']:
        a.on(stroke(d, 1), DEEP)
    a.on(stroke('M48 270 C50 273 50 277 49 280', 1), SHADE)
    a.on(stroke('M32 270 C31 276 31 282 32 288', 1), LIGHT)

    sl = layer('sleeves')
    for path, far in ((sleeve_f, True), (sleeve_n, False)):
        area = sl.shape(path, 'top', SHADE if far else BASE)
        inner = mask('M100 100 L130 100 L148 170 L100 170 Z') if far else mask('M62 108 L100 108 L100 172 L58 168 C66 150 72 130 62 108 Z')
        edge = area & inner & (sl.t <= DEEP)
        sl.t[edge] = SHADE if far else BASE
        for y in (120, 137, 154):
            d = ('M128 %d C142 %d 156 %d 172 %d' % (y+2, y+6, y+4, y-2)) if far else ('M30 %d C44 %d 58 %d 80 %d' % (y-2, y+5, y+7, y))
            sl.on(stroke(d, 6.4) & area & (sl.t >= SHADE), SHADE if far else BASE, 'stripe')
    for mat in ('top', 'stripe'):
        sl.on(mask('M70 110 C74 130 66 154 56 172 L80 172 L80 108 Z'), SHADE, only=mat)
    sl.on(stroke('M34 164 C43 169 53 169 61 165', 1.6), DEEP)

    h = layer('head')
    h.shape('M78 50 C71 45 68 55 72 62 C74 68 78 71 82 68 Z', 'mskin')
    h.on(stroke('M76 53 C73 56 74 61 78 64', 1), SHADE)
    h.shape('M98 24 C84 25 75 36 76 50 C76 62 78 72 84 80 C90 85 98 89 104 90 L113 89 C117 86 119 82 120 76 C122 70 124 64 123 60 C121 56 121 52 122 46 C123 36 116 29 110 26 C106 24 102 24 98 24 Z', 'mskin')
    h.on(mask('M76 54 C77 66 82 74 90 78 C96 84 102 88 108 90 L90 90 L76 72 Z'), SHADE)
    h.on(mask('M76 36 C90 44 106 38 124 42 L124 24 L76 24 Z'), SHADE)
    h.on(mask('M120 56 C118 62 120 68 116 76 C114 82 112 86 108 90 C116 88 120 80 122 70 C124 64 122 58 120 56 Z'), SHADE)
    h.on(mask('M90 62 C93 60 97 60 100 62 C98 64 94 65 91 64 Z'), LIGHT)
    h.on(mask('M103 83 C106 82 110 82 112 83 C110 85 106 85 103 83 Z'), LIGHT)

    k = {'k': ('mhair', LINE), 'd': ('mhair', DEEP), 'w': ('white', BASE), 's': ('white', SHADE), 'g': ('miris', BASE), 'G': ('miris', DEEP), 'l': ('miris', LIGHT), 'p': ('miris', LINE),
         'W': ('white', LIGHT), 'm': ('mskin', SHADE), 'n': ('mskin', DEEP), 'o': ('mskin', LINE), 'h': ('mskin', LIGHT), 'b': ('mskin', BASE)}
    f = layer('eyes')
    f.grid(87, 51, [
        '...kkkkkkkk...',
        '.kkkkkkkkkkkk.',
        'kkswGppppGwkk.',
        '.kwwGpWppGws..',
        '..wwGppppGws..',
        '...sGgllgGs...',
        '....mGggGm....',
        '.....mmmm.....'], k)
    f.grid(111, 51, [
        '..kkkkk...',
        '.kkkkkkkk.',
        'kkGpppGwkk',
        'swGWppGw..',
        '.wGpppGw..',
        '..gllgs...',
        '..mGgm....',
        '...mm.....'], k)
    f.grid(89, 48, ['mmmmmmmmm'], k)
    br = layer('brows')
    br.grid(86, 43, [
        'ddd..............',
        'ddddddddddd......',
        '..ddddddddddddd..',
        '.........dddddd..'], k)
    br.grid(110, 43, ['.......ddd.', '....ddddddd', 'ddddddddd..', 'dddd.......'], k)
    n = layer('nose')
    n.grid(104, 54, [
        '..m.....',
        '..m.....',
        '...m....',
        '...m....',
        '...m....',
        '...mm...',
        '....m...',
        '....mm..',
        '.....mm.',
        '.....hmm',
        '.....hhm',
        '..m...nm',
        '.mnnnnn.',
        '...mmm..'], k)
    mo = layer('mouth')
    mo.grid(97, 76, [
        '..............nn',
        'nn..........nn..',
        '..nnooooooonn...',
        '....mmmmmmm.....',
        '.....hhhh.......',
        '................',
        '......mmm.......'], k)
    bl = layer('marks')
    bl.grid(116, 66, ['m', '.'], k)

    fr = layer('hair_front')
    fr.shape('M70 56 L66 44 L70 42 L66 30 L74 30 L74 18 L83 22 L90 11 L97 18 L108 9 L111 18 L122 15 L121 23 L131 26 L126 30 L133 40 L127 40 L128 56 L124 52 L122 42 L117 47 L116 36 L110 46 L108 34 L100 44 L101 33 L91 43 L92 34 L84 44 L83 40 L80 48 L81 58 L76 54 L73 64 Z', 'mhair')
    for d in ['M66 44 L70 42 L80 48 L81 58 L76 54 L73 64 L70 56 Z', 'M92 34 L101 33 L100 44 L108 34 L110 46 L116 36 L117 47 L122 42 L124 52 L128 56 L127 40 L120 34 L108 28 Z', 'M84 44 L84 36 L92 30 L91 43 Z']:
        fr.on(mask(d), SHADE)
    for d, w in [('M74 30 C80 36 82 40 82 46', 2.4), ('M90 20 C86 28 84 34 84 40', 2), ('M108 16 C104 24 102 30 100 36', 2), ('M122 26 C122 32 124 36 127 40', 2)]:
        fr.on(stroke(d, .9, .9, w), DEEP)
    for d, w in [('M78 26 C74 34 72 40 74 46', 3.4), ('M94 17 C88 20 82 26 80 34', 3.4), ('M108 14 C100 18 94 22 91 30', 3), ('M118 20 C112 22 106 26 103 30', 2.4)]:
        fr.on(stroke(d, .9, .9, w), LIGHT)

    for l in L.values(): l.clean()
    return L

ORDER = ['arm_far', 'body', 'trousers', 'shirt', 'belt', 'arm_near', 'sleeves', 'head', 'marks', 'nose', 'mouth', 'eyes', 'hair_front', 'brows']
