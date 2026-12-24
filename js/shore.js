/* Everything around the pond (js/pond.js): light and dark, opening hours, photos, and the frog that travels along */
(function () {
    'use strict';

    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    function all(selector, from = document) { return Array.from(from.querySelectorAll(selector)); }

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

    // The browser handles the menu button, outside clicks, Escape and submenus.
    // Keep the swipe gesture, except over horizontally scrollable content.
    const menu = document.getElementById('menu');
    const toggle = document.getElementById('toggle-button');
    if (menu && toggle && menu.showPopover) {
        menu.addEventListener('click', event => {
            if (event.target.closest('a') && menu.matches(':popover-open')) menu.hidePopover();
        });
        menu.addEventListener('toggle', event => {
            if (event.newState === 'open') menu.querySelector('.menu-brand')?.focus();
        });
        new ResizeObserver(() => {
            if (!toggle.offsetWidth && menu.matches(':popover-open')) menu.hidePopover();
        }).observe(toggle);

        let start;
        document.addEventListener('touchstart', event => {
            start = event.touches.length === 1 && !event.target.closest('pre, .table-scroll, input, textarea, dialog')
                ? event.touches[0] : null;
        }, {passive: true});
        document.addEventListener('touchend', event => {
            if (!start || !toggle.offsetWidth) return;
            const end = event.changedTouches[0];
            const dx = end.clientX - start.clientX;
            if (Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(end.clientY - start.clientY)) return;
            if (dx < 0) menu.showPopover();
            else menu.hidePopover();
        });
    }

    // Long menu labels can still be read in full in the drawer.
    const barLinks = document.querySelector('.bar-links');
    if (barLinks) {
        new ResizeObserver(() => {
            barLinks.style.visibility = barLinks.scrollWidth > barLinks.clientWidth ? 'hidden' : '';
        }).observe(barLinks);
    }

    // A Grav form can have a label but no field ID. Leave explicit
    // associations and multi-control fields to the form author.
    all('main .form-field').forEach((field, index) => {
        const label = field.querySelector('.form-label label:not([for])');
        const inputs = field.querySelectorAll('input:not([type="hidden"]), select, textarea');
        if (label && inputs.length === 1 && !inputs[0].labels?.length) {
            if (!inputs[0].id) inputs[0].id = 'rana-field-' + index;
            label.htmlFor = inputs[0].id;
        }
    });

    // Wide tables scroll on their own.
    all('main table').forEach(function (table) {
        if (table.closest('.table-scroll')) return;
        var box = document.createElement('div');
        box.className = 'table-scroll';
        table.replaceWith(box);
        box.append(table);
    });

    // Keyboard readers only need a tab stop when there is more to scroll.
    const overflow = new ResizeObserver(entries => {
        for (const {target} of entries) {
            target.tabIndex = target.scrollWidth > target.clientWidth ? 0 : -1;
        }
    });
    all('main pre, main .table-scroll').forEach(box => overflow.observe(box));

    // Read the same timetable visitors see. An overnight shift belongs to
    // the day it started, including Sunday evening into Monday morning.
    const hours = document.querySelector('.hours[data-timezone]');
    if (hours) {
        const rows = all('.hours dl > div', hours);
        const minutes = value => {
            const time = value.trim();
            if (time === '24:00') return 1440;
            if (!/^([01]?\d|2[0-3])(:[0-5]\d)?$/.test(time)) return null;
            const [hour, minute = 0] = time.split(':').map(Number);
            return hour * 60 + minute;
        };
        function updateHours() {
            const parts = {};
            try {
                const clock = new Intl.DateTimeFormat('en-GB', {
                    timeZone: hours.dataset.timezone, hourCycle: 'h23',
                    weekday: 'short', hour: '2-digit', minute: '2-digit'
                });
                for (const part of clock.formatToParts(new Date())) parts[part.type] = part.value;
            } catch (error) {
                // A missing or unknown time zone is no reason to guess.
                return;
            }
            const day = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday) + 1;
            const now = Number(parts.hour) * 60 + Number(parts.minute);
            let until;
            for (const row of rows) {
                const from = Number(row.dataset.from);
                const to = Number(row.dataset.to);
                const includes = d => from <= to ? d >= from && d <= to : d >= from || d <= to;
                const [start, end] = row.querySelectorAll('time');
                const open = minutes(start.textContent);
                const close = minutes(end.textContent);
                // Leave the timetable visible without a badge if it is incomplete.
                if (!from || open === null || close === null) return;
                const overnight = close <= open;
                const carried = overnight && includes(day === 1 ? 7 : day - 1) && now < close;
                if (carried || (includes(day) && now >= open && (overnight || now < close))) until = end.textContent;
                row.classList.toggle('is-today', includes(day) || carried);
            }
            for (const badge of all('.open-now')) {
                badge.hidden = false;
                badge.classList.toggle('is-open', Boolean(until));
                badge.textContent = until ? hours.dataset.until.replace('%s', until) : hours.dataset.closed;
            }
        }
        updateHours();
        setInterval(updateHours, 60000);
    }

    // Without dialog support the gallery links still open the full photos.
    const dialog = document.querySelector('.big-photo');
    if (dialog && dialog.showModal) {
        const photos = all('.photos a');
        const image = dialog.querySelector('img');
        let current = 0;
        function showPhoto(index) {
            current = (index + photos.length) % photos.length;
            const link = photos[current];
            image.src = link.href;
            image.alt = link.querySelector('img').alt;
            dialog.querySelector('p').textContent = image.alt;
            if (!dialog.open) dialog.showModal();
        }
        photos.forEach((link, index) => link.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            showPhoto(index);
        }));
        for (const button of dialog.querySelectorAll('[data-step]')) {
            button.hidden = photos.length < 2;
            button.addEventListener('click', () => showPhoto(current + Number(button.dataset.step)));
        }
        dialog.addEventListener('keydown', event => {
            if (event.key === 'ArrowRight') showPhoto(current + 1);
            if (event.key === 'ArrowLeft') showPhoto(current - 1);
        });
        dialog.addEventListener('click', event => {
            if (event.target === image) showPhoto(current + 1);
            if (event.target === dialog || event.target.closest('.close-photo')) dialog.close();
        });
    }

    // The journey: a stream from stop to stop. The frog hops along as you scroll, and behind it the lilies open
    var stream = document.querySelector('.stream');
    if (!stream || !window.RanaPond) return;
    var stops = all('.stop', stream), pads = all('.stop-pad', stream), canvas = stream.querySelector('.stream-frog'), context = canvas.getContext('2d');
    var frog = Object.create(window.RanaPond.prototype), first = window.RanaPond.all[0];
    ['kind', 'skin', 'spots'].forEach(function (n) { frog[n] = first[n]; });
    var points = [], at = 0, hop = null, awake = false;

    function measure() {
        var box = stream.getBoundingClientRect(), narrow = window.matchMedia('(max-width: 1023px)').matches;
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
