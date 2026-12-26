/* Everything around the pond (js/pond.js): light and dark, opening hours, photos, and the frog that travels along */
(function () {
    'use strict';

    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    function all(selector, from = document) { return Array.from(from.querySelectorAll(selector)); }

    // Light or dark. Without a choice the page follows the setting of the device
    var meta = document.querySelector('meta[name="color-scheme"]');
    var themeMeta = document.querySelector('meta[name="theme-color"]');
    var switches = all('.scheme-switch');
    var device = window.matchMedia('(prefers-color-scheme: dark)');
    function syncChrome() {
        if (!meta) return;
        var isDark = meta.content === 'dark' || (meta.content !== 'light' && device.matches);
        if (themeMeta && window.ranaChrome) {
            themeMeta.content = isDark ? window.ranaChrome.dark : window.ranaChrome.light;
        }
        switches.forEach(function (btn) {
            var label = btn.querySelector(isDark ? '.to-light' : '.to-dark');
            if (btn.classList.contains('round-button') && label && label.textContent.trim()) {
                btn.setAttribute('aria-label', label.textContent.trim());
            }
            btn.setAttribute('aria-pressed', String(isDark));
        });
    }
    syncChrome();
    document.addEventListener('theme:colors', syncChrome);
    device.addEventListener('change', syncChrome);
    if (meta && switches.length) {
        switches.forEach(function (button) {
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

    // Long menu labels fall back cleanly to the drawer button without clipping.
    const bar = document.querySelector('.bar');
    const barLinks = bar?.querySelector('.bar-links');
    if (bar && barLinks) {
        const checkLinks = () => {
            bar.classList.remove('has-overflow');
            const over = barLinks.clientWidth > 0 && barLinks.scrollWidth > barLinks.clientWidth + 1;
            bar.classList.toggle('has-overflow', over);
        };
        new ResizeObserver(checkLinks).observe(bar);
        if (document.fonts) document.fonts.ready.then(checkLinks);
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

    // The journey: a quiet SVG stream curve connecting each stop.
    all('.stream').forEach(function (stream) {
        var pads = all('.stop-pad', stream);
        function measure() {
            var box = stream.getBoundingClientRect(), narrow = window.matchMedia('(max-width: 1023px)').matches;
            var points = pads.map(function (pad) {
                var b = pad.getBoundingClientRect();
                return { x: b.left - box.left + b.width / 2, y: b.top - box.top + b.height / 2 };
            });
            if (!points.length) return;
            var svg = stream.querySelector('svg.stream-water'), wide = narrow ? 8 : 34, d = '';
            svg.setAttribute('width', box.width);
            svg.setAttribute('height', box.height);
            var line = [{ x: points[0].x, y: 0 }].concat(points, [{ x: points[points.length - 1].x, y: box.height }]);
            line.forEach(function (p, i) {
                if (!i) { d = 'M' + p.x + ' ' + p.y; return; }
                var o = line[i - 1], h = p.y - o.y, s = i === 1 || i === line.length - 1 ? 0 : (i % 2 ? 1 : -1) * wide;
                d += 'C' + (o.x + s) + ' ' + (o.y + h * 0.38) + ' ' + (p.x + s) + ' ' + (p.y - h * 0.38) + ' ' + p.x + ' ' + p.y;
            });
            all('path', svg).forEach(function (path) { path.setAttribute('d', d); });
        }
        measure();
        new ResizeObserver(measure).observe(stream);
    });
})();
