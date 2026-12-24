/*
 * Rana gives every page its own pond, made from the letters of its title: where the lily pads lie, which ones are in
 * flower, and which frog lives there. The same title always gives the same pond.
 *
 * <div class="pond" data-pond="Page title"><canvas></canvas></div>
 *   data-frog="moor"   a certain frog instead of the one from the title: common, green, tree, moor, toad
 *   data-mini          small version for the tiles: nothing moves
 *   data-big           one huge pad with the frog on it, in the place where a photo would be
 *
 * Click on the water and the frog jumps to the nearest pad. The tadpoles keep away from the pointer.
 */
(function () {
    'use strict';

    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    // back, dark parts, stripes along the back, belly side
    var SKINS = {
        common: ['#a8763f', '#5c3a1c', '#d3a261', '#e0c48e'],
        green: ['#6f9f38', '#355a1b', '#b9cf6a', '#dfe6b0'],
        tree: ['#86c53c', '#4c8a22', '#a5dc62', '#eef3c4'],
        moor: ['#6b9bd1', '#33588c', '#a9c8ec', '#dbe8f7'],
        toad: ['#8f7a56', '#574629', '#a89268', '#d8cba8']
    };

    function seed(text) {
        var h = 1779033703 ^ text.length;
        for (var i = 0; i < text.length; i++) {
            h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
            h = h << 13 | h >>> 19;
        }
        return h >>> 0;
    }

    function random(a) {
        return function () {
            a = a + 0x6D2B79F5 | 0;
            var t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }

    function mix(a, b, t) { return a + (b - a) * t; }

    var dot = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    function clear(rgb, alpha) { return 'rgba(' + rgb.join(',') + ',' + alpha + ')'; }

    function Pond(element) {
        this.element = element;
        this.canvas = element.querySelector('canvas');
        this.context = this.canvas.getContext('2d');
        this.water = document.createElement('canvas');
        this.leaves = document.createElement('canvas');
        this.mini = element.hasAttribute('data-mini');
        this.title = element.getAttribute('data-pond') || '';
        var next = random(seed(this.title + '~'));
        var kinds = ['common', 'green', 'tree', 'common', 'green', 'moor', 'toad'];
        this.kind = SKINS[element.getAttribute('data-frog')] ? element.getAttribute('data-frog') : kinds[Math.floor(next() * kinds.length)];
        this.skin = SKINS[this.kind];
        this.spots = [];
        var many = this.kind === 'tree' ? 0 : this.kind === 'toad' ? 26 : 11;
        for (var i = 0; i < many; i++) {
            this.spots.push([(next() - 0.5) * 0.4, -0.22 + next() * 0.58, (this.kind === 'toad' ? 0.014 : 0.022) + next() * 0.026]);
        }
        this.probe = document.createElement('i');
        this.probe.hidden = true;
        element.append(this.probe);
        this.rings = [];
        this.pointer = null;
        this.frog = null;
        this.visible = false;
    }

    // The colours of the pond are set in css/pond.css (--water-1 ... --flower-3)
    Pond.prototype.read = function () {
        var self = this, style = getComputedStyle(this.element);
        this.dark = style.getPropertyValue('--pond-night').trim() === '1';
        this.colors = {};
        [['water-1', '#7fb9bf'], ['water-2', '#a9d2d2'], ['water-3', '#e6f0ef'], ['water-deep', '#428c96'], ['water-light', '#ffffff'], ['leaf-1', '#8ac454'], ['leaf-2', '#4f9a36'],
            ['flower-1', '#f3a9c4'], ['flower-2', '#fbd0de'], ['flower-3', '#fff0f4']].forEach(function (c) {
            self.probe.style.color = 'var(--' + c[0] + ',' + c[1] + ')';
            // One painted dot turns every notation of a colour into red, green and blue
            dot.clearRect(0, 0, 1, 1);
            dot.fillStyle = c[1];
            dot.fillStyle = getComputedStyle(self.probe).color;
            dot.fillRect(0, 0, 1, 1);
            var rgb = Array.prototype.slice.call(dot.getImageData(0, 0, 1, 1).data, 0, 3);
            self.colors[c[0]] = clear(rgb, 1);
            self.colors[c[0] + '-rgb'] = rgb;
        });
        if (this.element.classList.contains('pond-head')) {
            var bar = document.querySelector('meta[name="theme-color"]');
            if (bar) bar.content = this.colors['water-1'];
        }
    };

    Pond.prototype.layout = function () {
        var next = random(seed(this.title)), w = this.w, h = this.h, wide = window.matchMedia('(min-width: 900px)').matches;
        var area = this.mini ? { x: 0, y: 0, w: w, h: h } : wide
            ? { x: w * 0.47, y: -h * 0.02, w: w * 0.55, h: h * 1.02 }
            : { x: -w * 0.04, y: h * 0.06, w: w * 1.08, h: h * 0.5 };
        var unit = Math.sqrt(area.w * area.h);
        // Photos that float on the pond keep their place
        var frame = this.element.getBoundingClientRect(), keep = Array.prototype.map.call(this.element.querySelectorAll('[data-keep]'), function (e) {
            var b = e.getBoundingClientRect();
            return { x: b.left - frame.left + b.width / 2, y: b.top - frame.top + b.height / 2, r: e.offsetWidth / 2 };
        });
        // ... and no leaf hides the text or the links
        var texts = Array.prototype.map.call(this.element.querySelectorAll('.bar, .head-text > *'), function (e) {
            var range = document.createRange();
            range.selectNodeContents(e);
            var b = e.matches('.bar') ? e.getBoundingClientRect() : range.getBoundingClientRect();
            return { l: b.left - frame.left, t: b.top - frame.top, r: b.right - frame.left, b: b.bottom - frame.top };
        }).filter(function (b) { return b.r > b.l; });
        this.texts = texts;
        if (keep.length && wide) area = { x: w * 0.36, y: -h * 0.02, w: w * 0.66, h: h * 1.02 };
        if (keep.length && !wide) area = { x: -w * 0.04, y: h * 0.04, w: w * 1.08, h: Math.min(h * 0.62, keep[0].y + keep[0].r * 1.2) };
        var letters = Array.from(this.title.toLowerCase()).filter(function (c) { return /[\p{L}\p{N}]/u.test(c); });
        var count = this.mini ? 4 : Math.max(6, Math.min(wide ? 10 : 7, letters.length));
        function inside(pad) {
            return pad.x >= pad.r && pad.x <= w - pad.r && pad.y >= 60 + pad.r && pad.y <= h - pad.r - 26;
        }
        var before = this.pads;
        this.pads = [];
        if (this.element.hasAttribute('data-big')) {
            var big = wide ? Math.min(w * 0.2, h * 0.36) : Math.min(w * 0.36, h * 0.21);
            this.pads.push({ x: wide ? w * 0.74 : w * 0.6, y: wide ? h * 0.51 : 78 + big, r: big, turn: 2.2 + next() * 0.9, flower: false, tone: 0.5, big: true });
            count++;
        }
        for (var i = this.pads.length, tries = 0; i < count && tries < 600; tries++) {
            var letter = (letters[i] || 'r').codePointAt(0);
            var r = unit * (this.mini ? 0.15 : 0.088) * (0.75 + (letter % 13) / 13 * 0.75) * (1 - tries / 900) * (keep.length ? 0.86 : 1);
            var pad = { x: area.x + next() * area.w, y: area.y + next() * area.h, r: r, turn: next() * 6.3, flower: false, tone: next() };
            var free = texts.every(function (b) {
                return Math.hypot(pad.x - Math.max(b.l, Math.min(pad.x, b.r)), pad.y - Math.max(b.t, Math.min(pad.y, b.b))) > pad.r * 1.05 + 9;
            }) && keep.concat(this.pads).every(function (p) { return Math.hypot(p.x - pad.x, p.y - pad.y) > (p.r + pad.r) * 1.04; });
            // Give the frog two places to land before scattering leaves along the edges.
            if (i < 2 && tries < 180) {
                if (this.mini && !i) free = Math.hypot(pad.x - w / 2, pad.y - h / 2) + r < w / 2;
                else if (!this.mini && !inside(pad)) free = false;
            }
            if (free) { this.pads.push(pad); i++; }
        }
        // A very tall heading can fill all the available water.
        if (!this.pads.length) {
            this.frog = null;
            this.seats = [];
            this.morph = null;
            this.tadpoles = [];
            this.fireflies = [];
            return;
        }
        // A smaller pad is fine if a big photo leaves little room for a jump.
        this.seats = this.mini ? [this.pads[0]] : this.pads.filter(inside).sort(function (a, b) { return b.r - a.r; });
        if (!this.seats.length) this.seats = [this.pads[0]];
        var home = this.seats[0];
        this.pads.filter(function (p) {
            return p !== home && p.r > unit * 0.06;
        }).slice(0, this.mini ? 1 : 2).forEach(function (p) { p.flower = true; });
        // A new title: every leaf swims from its old place to the new one
        if (before && this.morph) {
            this.pads.forEach(function (p, n) {
                var old = before[n] || { x: p.x, y: p.y, r: 0, turn: p.turn };
                p.from = { x: old.x, y: old.y, r: old.r, turn: old.turn };
                p.to = { x: p.x, y: p.y, r: p.r, turn: p.turn };
            });
        }
        this.size = this.measure(home);
        this.tadpoles = [];
        for (i = 0; i < (this.mini ? 0 : wide ? 13 : 7); i++) {
            this.tadpoles.push({ x: area.x + next() * area.w, y: area.y + next() * area.h, a: next() * 6.3, v: 9 + next() * 14, p: next() * 6, s: 0.7 + next() * 0.6 });
        }
        this.fireflies = [];
        for (i = 0; i < 16; i++) this.fireflies.push([next() * w, next() * h * 0.8, next() * 6.3, 0.4 + next()]);
        this.area = area;
        this.frog = { x: home.x, y: home.y, a: mix(-0.9, 0.9, next()), pad: home, jump: null };
    };

    Pond.prototype.measure = function (pad) {
        return this.mini ? pad.r * 1.15 : pad.big ? pad.r * 1.02 : Math.min(pad.r * 1.1, 150);
    };

    Pond.prototype.paint = function () {
        this.read();
        var c = this.water.getContext('2d'), w = this.w, h = this.h, night = this.dark, k = this.colors, next = random(seed(this.title + '='));
        c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
        var g = c.createLinearGradient(0, 0, 0, h);
        [k['water-1'], k['water-2'], k['water-3']].forEach(function (color, i) { g.addColorStop([0, 0.55, 1][i], color); });
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        // Deep and shallow places
        for (var i = 0; i < 16; i++) {
            var x = next() * w, y = next() * h * 0.9, r = h * (0.2 + next() * 0.4), blot = c.createRadialGradient(x, y, 0, x, y, r);
            var tone = i % 3 ? k['water-light-rgb'] : k['water-deep-rgb'];
            blot.addColorStop(0, clear(tone, i % 3 ? (night ? 0.1 : 0.2) : 0.22));
            blot.addColorStop(1, clear(tone, 0));
            c.fillStyle = blot;
            c.fillRect(x - r, y - r, r * 2, r * 2);
        }
        if (night) {
            var mx = w * 0.2, my = h * 0.24, moon = c.createRadialGradient(mx, my, 0, mx, my, h * 0.5);
            moon.addColorStop(0, clear(k['water-light-rgb'], 0.3));
            moon.addColorStop(0.12, clear(k['water-light-rgb'], 0.13));
            moon.addColorStop(1, clear(k['water-light-rgb'], 0));
            c.fillStyle = moon;
            c.fillRect(0, 0, w, h);
        }
        // Light lines on the surface
        c.lineCap = 'round';
        for (i = 0; i < (this.mini ? 9 : 34); i++) {
            var lx = next() * w, ly = next() * h, long = 18 + next() * 70;
            c.strokeStyle = clear(k['water-light-rgb'], night ? 0.04 + next() * 0.08 : 0.15 + next() * 0.35);
            c.lineWidth = 1 + next() * 1.4;
            c.beginPath();
            c.moveTo(lx, ly);
            c.quadraticCurveTo(lx + long / 2, ly - 4 - next() * 5, lx + long, ly);
            c.stroke();
        }

        this.paintLeaves();
    };

    Pond.prototype.paintLeaves = function () {
        var c = this.leaves.getContext('2d'), w = this.w, h = this.h, night = this.dark, k = this.colors, next = random(seed('weeds')), i;
        c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
        c.clearRect(0, 0, w, h);
        if (!this.pads.length) return;
        // Duckweed
        var weeds = [k['leaf-1'], k['leaf-2']];
        for (i = 0; i < (this.mini ? 14 : Math.min(70, w / 10)); i++) {
            var edge = this.pads[Math.floor(next() * this.pads.length)], a = next() * 6.3, far = edge.r * (1.1 + next() * 0.5);
            c.fillStyle = weeds[i % 2];
            c.beginPath();
            c.arc(edge.x + Math.cos(a) * far, edge.y + Math.sin(a) * far, 1.5 + next() * 2.6, 0, 7);
            c.fill();
        }
        this.pads.forEach(function (p) { leaf(c, p, night, k); });
        this.pads.forEach(function (p) { if (p.flower) flower(c, p.x + p.r * 0.42, p.y - p.r * 0.3, p.r * 0.5, p.turn, k); });
    };

    function leaf(c, p, night, k) {
        var gap = 0.24, i;
        function shape(r) {
            c.beginPath();
            c.moveTo(r * 0.06, 0);
            c.arc(0, 0, r, gap, Math.PI * 2 - gap);
            c.closePath();
        }
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.turn);
        c.save();
        c.rotate(-p.turn);
        c.translate(p.r * 0.05, p.r * 0.09);
        c.rotate(p.turn);
        c.fillStyle = night ? 'rgba(0,8,12,.5)' : 'rgba(18,62,72,.28)';
        shape(p.r);
        c.fill();
        c.restore();
        var g = c.createRadialGradient(0, 0, 0, 0, 0, p.r);
        g.addColorStop(0, k['leaf-1']);
        g.addColorStop(0.88, k['leaf-2']);
        g.addColorStop(1, k['leaf-1']);
        c.fillStyle = g;
        shape(p.r);
        c.fill();
        c.fillStyle = p.tone > 0.5 ? 'rgba(255,255,255,' + (p.tone - 0.5) * 0.22 + ')' : 'rgba(0,30,20,' + (0.5 - p.tone) * 0.26 + ')';
        c.fill();
        c.strokeStyle = night ? 'rgba(200,235,215,.15)' : 'rgba(245,255,220,.4)';
        c.lineCap = 'round';
        for (i = 0; i < 13; i++) {
            var a = gap + 0.12 + i * (Math.PI * 2 - 2 * gap - 0.24) / 12;
            c.lineWidth = Math.max(0.7, p.r * 0.014);
            c.beginPath();
            c.moveTo(0, 0);
            c.lineTo(Math.cos(a) * p.r * 0.68, Math.sin(a) * p.r * 0.68);
            c.lineTo(Math.cos(a - 0.09) * p.r * 0.92, Math.sin(a - 0.09) * p.r * 0.92);
            c.moveTo(Math.cos(a) * p.r * 0.68, Math.sin(a) * p.r * 0.68);
            c.lineTo(Math.cos(a + 0.09) * p.r * 0.92, Math.sin(a + 0.09) * p.r * 0.92);
            c.stroke();
        }
        c.restore();
    }

    function flower(c, x, y, r, turn, k) {
        c.save();
        c.translate(x, y);
        c.rotate(turn);
        [[1, 9, k['flower-1']], [0.78, 8, k['flower-2']], [0.52, 7, k['flower-3']]].forEach(function (ring, n) {
            for (var i = 0; i < ring[1]; i++) {
                c.save();
                c.rotate(i * Math.PI * 2 / ring[1] + n * 0.35);
                c.fillStyle = ring[2];
                c.strokeStyle = 'rgba(70,10,40,.28)';
                c.lineWidth = 0.8;
                c.beginPath();
                c.moveTo(0, 0);
                c.bezierCurveTo(r * 0.3 * ring[0], -r * 0.3, r * 0.22 * ring[0], -r * 0.8 * ring[0], 0, -r * ring[0]);
                c.bezierCurveTo(-r * 0.22 * ring[0], -r * 0.8 * ring[0], -r * 0.3 * ring[0], -r * 0.3, 0, 0);
                c.fill();
                c.stroke();
                c.restore();
            }
        });
        c.fillStyle = '#f3bd35';
        c.beginPath();
        c.arc(0, 0, r * 0.17, 0, 7);
        c.fill();
        c.restore();
    }

    // Seen from above, the head points up. "stretch" 0: sits, 1: in the middle of a jump
    Pond.prototype.drawFrog = function (c, x, y, size, angle, stretch, night, breath) {
        var skin = this.skin, side;
        function limb(points, width, color) {
            c.strokeStyle = color;
            c.lineWidth = width;
            c.lineJoin = c.lineCap = 'round';
            c.beginPath();
            points.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); });
            c.stroke();
        }
        function toes(px, py, direction, length, count) {
            for (var i = 0; i < count; i++) {
                var a = direction + (i - (count - 1) / 2) * 0.42;
                limb([[px, py], [px + Math.cos(a) * length, py + Math.sin(a) * length]], 0.034, skin[0]);
            }
        }
        var s = stretch;
        c.save();
        c.translate(x, y);
        c.rotate(angle);
        c.scale(size, size);
        for (side = -1; side <= 1; side += 2) {
            var knee = [side * mix(0.5, 0.34, s), mix(0.12, 0.66, s)], ankle = [side * mix(0.29, 0.3, s), mix(0.5, 1.02, s)];
            var foot = [side * mix(0.52, 0.36, s), mix(0.6, 1.3, s)];
            toes(foot[0], foot[1], side > 0 ? mix(0.5, 1.4, s) : Math.PI - mix(0.5, 1.4, s), 0.17, 4);
            limb([ankle, foot], 0.075, skin[1]);
            limb([ankle, foot], 0.055, skin[0]);
            limb([knee, ankle], 0.15, skin[1]);
            limb([knee, ankle], 0.12, skin[0]);
            limb([[side * 0.13, 0.36], knee], 0.21, skin[1]);
            limb([[side * 0.13, 0.36], knee], 0.18, skin[0]);
            // Dark bars on the legs
            if (this.kind !== 'tree') {
                [0.3, 0.55, 0.8].forEach(function (t) {
                    var bx = mix(knee[0], ankle[0], t), by = mix(knee[1], ankle[1], t);
                    limb([[bx - 0.045, by - side * 0.012], [bx + 0.045, by + side * 0.012]], 0.035, skin[1]);
                });
            }
            var elbow = [side * mix(0.42, 0.3, s), mix(-0.06, -0.4, s)], hand = [side * mix(0.4, 0.2, s), mix(-0.31, -0.74, s)];
            toes(hand[0], hand[1], -Math.PI / 2 + side * 0.35, 0.11, 4);
            limb([[side * 0.2, -0.13], elbow, hand], 0.115, skin[1]);
            limb([[side * 0.2, -0.13], elbow, hand], 0.09, skin[0]);
        }
        // Body
        var b = breath || 0;
        c.beginPath();
        c.moveTo(0, -0.53);
        c.bezierCurveTo(0.13, -0.53, 0.23, -0.4, 0.26, -0.24);
        c.bezierCurveTo(0.33 + b, -0.08, 0.32 + b, 0.18, 0.2, 0.38);
        c.bezierCurveTo(0.14, 0.5, 0.05, 0.53, 0, 0.53);
        c.bezierCurveTo(-0.05, 0.53, -0.14, 0.5, -0.2, 0.38);
        c.bezierCurveTo(-0.32 - b, 0.18, -0.33 - b, -0.08, -0.26, -0.24);
        c.bezierCurveTo(-0.23, -0.4, -0.13, -0.53, 0, -0.53);
        c.closePath();
        var g = c.createRadialGradient(-0.06, -0.08, 0.02, 0, 0, 0.6);
        g.addColorStop(0, skin[2]);
        g.addColorStop(0.45, skin[0]);
        g.addColorStop(1, skin[1]);
        c.fillStyle = g;
        c.fill();
        c.save();
        c.clip();
        c.fillStyle = skin[1];
        c.globalAlpha = 0.8;
        this.spots.forEach(function (p) { c.beginPath(); c.ellipse(p[0], p[1], p[2] * 1.2, p[2] * 1.5, p[0] * 9, 0, 7); c.fill(); });
        c.globalAlpha = 1;
        c.restore();
        for (side = -1; side <= 1; side += 2) {
            if (this.kind !== 'tree' && this.kind !== 'toad') {
                c.strokeStyle = skin[2];
                c.lineWidth = 0.03;
                c.beginPath();
                c.moveTo(side * 0.17, -0.24);
                c.bezierCurveTo(side * 0.2, 0, side * 0.17, 0.2, side * 0.1, 0.4);
                c.stroke();
            }
            // Dark patch behind the eye
            c.fillStyle = skin[1];
            c.beginPath();
            c.ellipse(side * 0.225, -0.22, 0.035, 0.085, side * -0.35, 0, 7);
            c.fill();
            // Eyes
            c.fillStyle = skin[1];
            c.beginPath();
            c.arc(side * 0.175, -0.335, 0.088, 0, 7);
            c.fill();
            c.fillStyle = '#e9bd4a';
            c.beginPath();
            c.arc(side * 0.187, -0.34, 0.066, 0, 7);
            c.fill();
            c.fillStyle = '#17130c';
            c.beginPath();
            c.ellipse(side * 0.196, -0.345, 0.03, 0.046, side * 0.3, 0, 7);
            c.fill();
            c.fillStyle = 'rgba(255,255,255,.9)';
            c.beginPath();
            c.arc(side * 0.196 - 0.012, -0.362, 0.013, 0, 7);
            c.fill();
            c.fillStyle = skin[1];
            c.beginPath();
            c.arc(side * 0.045, -0.475, 0.012, 0, 7);
            c.fill();
        }
        if (night) {
            c.globalCompositeOperation = 'source-atop';
        }
        c.restore();
    };

    Pond.prototype.resize = function () {
        // Rotated thumbnail masks have a larger bounding box than their canvas.
        var width = this.element.clientWidth, height = this.element.clientHeight, self = this;
        if (!width || !height) return;
        this.ratio = Math.min(window.devicePixelRatio || 1, 2);
        this.w = width;
        this.h = height;
        [this.canvas, this.water, this.leaves].forEach(function (c) {
            c.width = Math.round(width * self.ratio);
            c.height = Math.round(height * self.ratio);
        });
        this.morph = null;
        this.layout();
        this.paint();
        this.draw(performance.now(), 0);
    };

    // The title changed (somebody types): the same water, other leaves
    Pond.prototype.rename = function () {
        this.title = this.element.getAttribute('data-pond') || '';
        if (!this.w || !this.frog) return this.resize();
        var head = this.element.querySelector('h1'), length = this.title.length;
        if (head) {
            head.classList.toggle('is-long', length > 22);
            head.classList.toggle('is-short', length < 9);
        }
        this.morph = still.matches || this.mini ? null : { start: performance.now() };
        var seat = this.pads.indexOf(this.frog.pad), angle = this.frog.a;
        this.layout();
        if (this.morph) { this.frog.pad = this.pads[seat] || this.frog.pad; this.frog.a = angle; }
        this.paintLeaves();
        this.draw(performance.now(), 0);
    };

    Pond.prototype.swim = function (now) {
        // A frame timestamp can predate the input event that changed the title.
        var t = Math.max(0, Math.min(1, (now - this.morph.start) / 700));
        var e = 1 - Math.pow(1 - t, 3);
        this.pads.forEach(function (p) {
            if (!p.from) return;
            ['x', 'y', 'r', 'turn'].forEach(function (n) { p[n] = mix(p.from[n], p.to[n], e); });
        });
        this.frog.x = this.frog.pad.x;
        this.frog.y = this.frog.pad.y;
        this.paintLeaves();
        if (t === 1) {
            this.morph = null;
            // The leaf of the frog has moved out of the picture: jump back in
            if (this.seats.indexOf(this.frog.pad) < 0) this.jumpTo(this.seats[0]);
        }
    };

    Pond.prototype.ring = function (x, y, size) {
        this.rings.push({ x: x, y: y, size: size, start: performance.now() });
        if (this.rings.length > 14) this.rings.shift();
    };

    Pond.prototype.draw = function (now, step) {
        var c = this.context, night = this.dark, self = this, area = this.area;
        if (this.morph) this.swim(now);
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.drawImage(this.water, 0, 0);
        c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);

        this.tadpoles.forEach(function (t) {
            var turn = Math.sin(now / 1300 + t.p) * 0.5, speed = t.v;
            if (self.pointer) {
                var dx = t.x - self.pointer.x, dy = t.y - self.pointer.y, d = Math.hypot(dx, dy);
                if (d < 130) {
                    var away = Math.atan2(dy, dx), diff = Math.atan2(Math.sin(away - t.a), Math.cos(away - t.a));
                    turn = diff * 6;
                    speed = 150;
                }
            }
            t.a += turn * step;
            t.x += Math.cos(t.a) * speed * step;
            t.y += Math.sin(t.a) * speed * step;
            if (t.x < area.x) t.x = area.x + area.w;
            if (t.x > area.x + area.w) t.x = area.x;
            if (t.y < -10) t.y = self.h * 0.9;
            if (t.y > area.y + area.h) t.y = 0;
            c.save();
            if (self.texts.some(b => t.x >= b.l - 10 && t.x <= b.r + 10 && t.y >= b.t - 10 && t.y <= b.b + 10)) c.globalAlpha = 0.14;
            c.translate(t.x, t.y);
            c.rotate(t.a);
            c.scale(t.s, t.s);
            c.fillStyle = c.strokeStyle = night ? 'rgba(2,10,14,.75)' : 'rgba(28,52,54,.62)';
            c.lineWidth = 2.2;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(-4, 0);
            var wave = Math.sin(now / (speed > 100 ? 45 : 130) + t.p) * 4;
            c.quadraticCurveTo(-10, wave, -18, -wave);
            c.stroke();
            c.beginPath();
            c.ellipse(0, 0, 6.5, 4.6, 0, 0, 7);
            c.fill();
            c.restore();
        });

        this.rings = this.rings.filter(function (r) { return now - r.start < 2600; });
        this.rings.forEach(function (r) {
            for (var i = 0; i < 3; i++) {
                var t = (now - r.start - i * 260) / 2000;
                if (t <= 0 || t >= 1) continue;
                c.strokeStyle = (night ? 'rgba(170,230,222,' : 'rgba(255,255,255,') + (1 - t) * (night ? 0.5 : 0.9) + ')';
                c.lineWidth = 2.4 * (1 - t) + 0.4;
                c.beginPath();
                c.ellipse(r.x, r.y, r.size * (0.25 + t), r.size * (0.25 + t), 0, 0, 7);
                c.stroke();
            }
        });

        c.setTransform(1, 0, 0, 1, 0, 0);
        c.drawImage(this.leaves, 0, 0);
        c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);

        if (!this.frog) return;
        var f = this.frog, high = 0, stretch = 0, x = f.x, y = f.y;
        if (f.jump) {
            var t = Math.max(0, Math.min(1, (now - f.jump.start) / f.jump.time));
            var ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            x = mix(f.jump.from.x, f.jump.to.x, ease);
            y = mix(f.jump.from.y, f.jump.to.y, ease);
            high = Math.sin(t * Math.PI);
            stretch = Math.min(1, high * 1.25);
            this.size = mix(f.jump.size, this.measure(f.pad), ease);
            if (t === 1) {
                f.x = x = f.jump.to.x;
                f.y = y = f.jump.to.y;
                f.jump = null;
                high = stretch = 0;
                this.ring(x, y, f.pad.r * 1.7);
            }
        } else if (this.pointer && step) {
            // It follows the pointer with its head
            var to = Math.atan2(this.pointer.y - f.y, this.pointer.x - f.x) + Math.PI / 2;
            var d = Math.atan2(Math.sin(to - f.a), Math.cos(to - f.a));
            if (Math.hypot(this.pointer.y - f.y, this.pointer.x - f.x) > this.size * 0.6) f.a += d * Math.min(1, step * 2.4);
        }
        var size = this.size * (1 + high * 0.28);
        c.save();
        c.globalAlpha = (night ? 0.42 : 0.26) * (1 - high * 0.45);
        c.fillStyle = '#04181c';
        c.beginPath();
        c.ellipse(x + 3 + high * 22, y + 6 + high * 46, size * 0.36, size * 0.5, f.a, 0, 7);
        c.fill();
        c.restore();
        this.drawFrog(c, x, y - high * 18, size, f.a, stretch, night, this.mini ? 0 : Math.sin(now / 620) * 0.012);

        if (night && !this.mini) {
            this.fireflies.forEach(function (l) {
                var on = Math.max(0, Math.sin(now / 1100 * l[3] + l[2])), fx = l[0] + Math.sin(now / 2600 + l[2]) * 26, fy = l[1] + Math.cos(now / 3100 + l[2]) * 18;
                var glow = c.createRadialGradient(fx, fy, 0, fx, fy, 15);
                glow.addColorStop(0, 'rgba(240,250,150,' + on * 0.9 + ')');
                glow.addColorStop(0.18, 'rgba(214,240,110,' + on * 0.45 + ')');
                glow.addColorStop(1, 'rgba(214,240,110,0)');
                c.fillStyle = glow;
                c.fillRect(fx - 15, fy - 15, 30, 30);
            });
        }
    };

    Pond.prototype.jumpTo = function (pad) {
        var f = this.frog;
        if (!f || !pad || f.jump || pad === f.pad) return;
        var far = Math.hypot(pad.x - f.x, pad.y - f.y);
        f.a = Math.atan2(pad.y - f.y, pad.x - f.x) + Math.PI / 2;
        this.ring(f.x, f.y, f.pad.r * 1.5);
        f.pad = pad;
        f.jump = { from: { x: f.x, y: f.y }, to: { x: pad.x, y: pad.y }, size: this.size, start: performance.now(), time: 380 + Math.min(420, far * 0.7) };
    };

    Pond.prototype.run = function () {
        var self = this, last = 0;
        if (this.running || still.matches || this.mini) return;
        this.running = true;
        window.requestAnimationFrame(function frame(now) {
            if (!self.visible || document.hidden || still.matches || !self.frog) { self.running = false; return; }
            // 30 pictures a second are enough for a quiet pond
            if (self.frog.jump || self.pointer || self.morph || now - last > 32) {
                self.draw(now, Math.min(0.05, last ? (now - last) / 1000 : 0));
                last = now;
            }
            window.requestAnimationFrame(frame);
        });
    };

    Pond.prototype.listen = function () {
        var self = this, box = function (event) {
            var b = self.element.getBoundingClientRect();
            return { x: event.clientX - b.left, y: event.clientY - b.top };
        };
        this.element.addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') self.pointer = box(e); });
        this.element.addEventListener('pointerleave', function () { self.pointer = null; });
        this.element.addEventListener('click', function (e) {
            if (still.matches || !self.frog || e.target.closest('a, button')) return;
            var p = box(e), f = self.frog;
            self.ring(p.x, p.y, 60);
            var on = Math.hypot(p.x - f.x, p.y - f.y) < f.pad.r;
            var choice = self.seats.filter(function (s) { return s !== f.pad; }).sort(function (a, b) {
                return Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y);
            });
            var nearest = choice[0];
            if (!nearest) return;
            // Touch the frog and it always jumps. Otherwise only if another pad is closer to the finger than its own
            if (on || Math.hypot(nearest.x - p.x, nearest.y - p.y) < Math.hypot(f.pad.x - p.x, f.pad.y - p.y)) self.jumpTo(nearest);
        });
    };

    // On arrival the frog jumps in from another pad
    Pond.prototype.arrive = function () {
        if (still.matches || !this.seats || this.seats.length < 2) return;
        var self = this;
        this.frog.pad = this.seats[1];
        this.frog.x = this.seats[1].x;
        this.frog.y = this.seats[1].y;
        this.size = this.measure(this.seats[1]);
        setTimeout(function () { self.jumpTo(self.seats[0]); }, 900);
    };

    var ponds = Array.prototype.map.call(document.querySelectorAll('[data-pond]'), function (e) { return new Pond(e); });
    if (!ponds.length) return;

    // A guide can have many illustrated links. Only allocate their drawing
    // buffers when they first come into view.
    const byElement = new Map(ponds.map(p => [p.element, p]));
    function fit(p) {
        if (p.element.clientWidth !== p.w || p.element.clientHeight !== p.h) p.resize();
    }
    const sizes = new ResizeObserver(entries => {
        for (const entry of entries) {
            const p = byElement.get(entry.target);
            if (!p.mini || p.visible) fit(p);
        }
    });
    const seen = new IntersectionObserver(entries => {
        for (const entry of entries) {
            const p = byElement.get(entry.target);
            p.visible = entry.isIntersecting;
            if (p.visible) {
                fit(p);
                p.run();
            }
        }
    });
    const names = new MutationObserver(changes => {
        for (const change of changes) byElement.get(change.target).rename();
    });
    for (const p of ponds) {
        seen.observe(p.element);
        names.observe(p.element, { attributes: true, attributeFilter: ['data-pond'] });
        sizes.observe(p.element, {box: 'border-box'});
        if (!p.mini) {
            p.resize();
            p.listen();
            p.arrive();
        }
    }
    function repaint() {
        ponds.forEach(function (p) {
            if (!p.w) return;
            p.paint();
            p.draw(performance.now(), 0);
        });
    }
    still.addEventListener('change', function () {
        ponds.forEach(function (p) {
            if (p.mini) return;
            p.resize();
            if (p.visible) p.run();
        });
    });
    document.addEventListener('theme:colors', repaint);
    window.RanaPond = Pond;
    Pond.all = ponds;
    document.addEventListener('visibilitychange', function () { ponds.forEach(function (p) { if (p.visible) p.run(); }); });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', repaint);
})();
