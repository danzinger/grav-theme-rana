/* Everything around the pond (js/pond.js): light and dark, opening hours, photos, and the frog that travels along */
(function () {
    'use strict';

    var root = document.documentElement;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    function all(selector, from) { return Array.prototype.slice.call((from || document).querySelectorAll(selector)); }

    // Light or dark. Without a choice the page follows the setting of the device
    var meta = document.querySelector('meta[name="color-scheme"]');
    var button = document.querySelector('.scheme-switch');
    var device = window.matchMedia('(prefers-color-scheme: dark)');
    if (meta && button) {
        button.addEventListener('click', function () {
            var start = button.getAttribute('data-default');
            var now = meta.content === 'light' || meta.content === 'dark' ? meta.content : device.matches ? 'dark' : 'light';
            var next = now === 'dark' ? 'light' : 'dark';
            var usual = start === 'light dark' ? (device.matches ? 'dark' : 'light') : start;
            meta.content = next === usual ? start : next;
            try {
                if (next === usual) localStorage.removeItem('rana-scheme');
                else localStorage.setItem('rana-scheme', next);
            } catch (e) { /* storage is blocked: the choice lasts for this page */ }
            document.dispatchEvent(new Event('theme:colors'));
        });
    }

    // Links to a part of the same page close the menu first
    all('#menu a[href^="#"]').forEach(function (link) {
        link.addEventListener('click', function (e) {
            var target = document.querySelector(link.getAttribute('href'));
            if (!target || !root.classList.contains('slideout-open')) return;
            e.preventDefault();
            document.querySelector('#toggle-button').click();
            setTimeout(function () { target.scrollIntoView(); history.replaceState(null, '', link.getAttribute('href')); }, 330);
        });
    });

    // Wide tables scroll on their own
    all('.content > table').forEach(function (table) {
        var box = document.createElement('div');
        box.className = 'table-scroll';
        box.tabIndex = 0;
        table.replaceWith(box);
        box.append(table);
    });

    // Opening hours: today, and whether it is open right now where the shop is
    var hours = document.querySelector('.hours[data-hours]');
    if (hours) {
        var rows = JSON.parse(hours.getAttribute('data-hours')), zone = hours.getAttribute('data-timezone');
        var clock = { hourCycle: 'h23', weekday: 'short', hour: '2-digit', minute: '2-digit' };
        if (zone) clock.timeZone = zone;
        var minutes = function (text) { var t = String(text).split(':'); return t[0] * 60 + (+t[1] || 0); };
        var show = function () {
            var parts = {};
            try {
                new Intl.DateTimeFormat('en-GB', clock).formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
            } catch (e) { return; }
            var day = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday) + 1, now = parts.hour * 60 + +parts.minute, until = null;
            var on = function (row, d) { var from = +row.from, to = +(row.to || row.from); return from <= to ? d >= from && d <= to : d >= from || d <= to; };
            rows.forEach(function (row) {
                var open = minutes(row.open), close = minutes(row.close), late = close <= open, before = day === 1 ? 7 : day - 1;
                if (on(row, day) && now >= open && (late || now < close)) until = row.close;
                if (late && on(row, before) && now < close) until = row.close;
            });
            all('.hours dl > div').forEach(function (line, i) { line.classList.toggle('is-today', on(rows[i], day)); });
            all('.open-now').forEach(function (e) {
                e.hidden = false;
                e.classList.toggle('is-open', !!until);
                e.textContent = until ? hours.getAttribute('data-until').replace('%s', until) : hours.getAttribute('data-closed');
            });
        };
        show();
        setInterval(show, 60000);
    }

    // A photo of the gallery in full size
    var dialog = document.querySelector('.big-photo');
    if (dialog && dialog.showModal) {
        var links = all('.photos a'), current = 0;
        var open = function (i) {
            current = (i + links.length) % links.length;
            dialog.querySelector('img').src = links[current].href;
            dialog.querySelector('img').alt = links[current].getAttribute('data-text');
            dialog.querySelector('p').textContent = links[current].getAttribute('data-text');
            if (!dialog.open) dialog.showModal();
        };
        links.forEach(function (link, i) { link.addEventListener('click', function (e) { e.preventDefault(); open(i); }); });
        dialog.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') open(current + 1); if (e.key === 'ArrowLeft') open(current - 1); });
        dialog.addEventListener('click', function (e) { if (e.target.tagName === 'IMG') open(current + 1); else dialog.close(); });
    }

    // The journey: a stream from stop to stop. The frog hops along as you scroll, and behind it the lilies open
    var stream = document.querySelector('.stream');
    if (!stream || !window.RanaPond) return;
    var stops = all('.stop', stream), pads = all('.stop-pad', stream), canvas = stream.querySelector('.stream-frog'), context = canvas.getContext('2d');
    var frog = Object.create(window.RanaPond.prototype), first = window.RanaPond.all[0];
    ['kind', 'skin', 'spots'].forEach(function (n) { frog[n] = first[n]; });
    var points = [], at = 0, hop = null, awake = false;

    function measure() {
        var box = stream.getBoundingClientRect(), narrow = box.width < 760;
        points = pads.map(function (pad) {
            var b = pad.getBoundingClientRect();
            return { x: b.left - box.left + b.width / 2, y: b.top - box.top + b.height / 2, r: b.width / 2 };
        });
        var svg = stream.querySelector('svg.stream-water'), wide = narrow ? 14 : 150, d = '';
        svg.setAttribute('width', box.width);
        svg.setAttribute('height', box.height);
        var line = [{ x: points[0].x, y: narrow ? -20 : -50 }].concat(points, [{ x: points[points.length - 1].x, y: box.height + (narrow ? -30 : 20) }]);
        line.forEach(function (p, i) {
            if (!i) { d = 'M' + p.x + ' ' + p.y; return; }
            var o = line[i - 1], h = p.y - o.y, s = i === 1 || i === line.length - 1 ? 0 : (i % 2 ? 1 : -1) * wide;
            d += 'C' + (o.x + s) + ' ' + (o.y + h * 0.38) + ' ' + (p.x + s) + ' ' + (p.y - h * 0.38) + ' ' + p.x + ' ' + p.y;
        });
        all('path', svg).forEach(function (path) { path.setAttribute('d', d); });
        if (!hop) place(points[at].x, points[at].y, 0, angle(at), 1);
    }
    function angle(i) {
        var a = points[i], b = points[i + 1] || { x: a.x, y: a.y + 100 };
        return Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2 + (i % 2 ? 0.45 : -0.45);
    }
    function place(x, y, stretch, turn, grow) {
        var size = points[at].r * 2.05, scale = canvas.width / (size * 2.2);
        canvas.style.width = canvas.style.height = size * 2.2 + 'px';
        canvas.style.transform = 'translate(' + (x - size * 1.1) + 'px,' + (y - size * 1.1) + 'px)';
        context.setTransform(scale, 0, 0, scale, 0, 0);
        context.clearRect(0, 0, size * 2.2, size * 2.2);
        context.globalAlpha = 0.22;
        context.fillStyle = '#04181c';
        context.beginPath();
        context.ellipse(size * 1.1 + 3 + stretch * 14, size * 1.1 + 5 + stretch * 26, size * 0.24, size * 0.33, turn, 0, 7);
        context.fill();
        context.globalAlpha = 1;
        frog.drawFrog(context, size * 1.1, size * 1.1, size * 0.6 * grow, turn, stretch, false, 0);
    }
    function wanted() {
        var middle = window.innerHeight * 0.56, top = stream.getBoundingClientRect().top, i = 0;
        points.forEach(function (p, n) { if (top + p.y < middle) i = n; });
        return i;
    }
    function bloom() { stops.forEach(function (s, i) { s.classList.toggle('is-past', i < at); s.classList.toggle('is-here', i === at); }); }
    function step(now) {
        var target = wanted();
        if (!hop && target !== at) {
            if (still.matches) { at = target; bloom(); measure(); awake = false; return; }
            var next = at + (target > at ? 1 : -1);
            // Far behind (somebody jumped down the page): skip what nobody sees
            if (Math.abs(target - at) > 2) { at = target - (target > at ? 1 : -1); next = target; }
            hop = { from: at, to: next, start: now };
            stops[at].classList.remove('is-here');
        }
        if (!hop) { awake = false; return; }
        var a = points[hop.from], b = points[hop.to], t = Math.min(1, (now - hop.start) / 560);
        var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, high = Math.sin(t * Math.PI);
        var turn = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
        place(a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e - high * 26, Math.min(1, high * 1.2), turn, 1 + high * 0.35);
        if (t === 1) { at = hop.to; hop = null; bloom(); place(b.x, b.y, 0, angle(at), 1); }
        window.requestAnimationFrame(step);
    }
    function wake() { if (!awake) { awake = true; window.requestAnimationFrame(step); } }
    measure();
    bloom();
    new ResizeObserver(measure).observe(stream);
    window.addEventListener('scroll', wake, { passive: true });
    wake();
})();
