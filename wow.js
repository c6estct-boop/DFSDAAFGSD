/* ============================================================
   XENOX SOFTWARE — WOW LAYER SCRIPT
   Particle hero field, marquee, stat counters, card tilt,
   back-to-top and language sync for the new blocks.
   ============================================================ */
(function () {
    'use strict';

    var reduceMotion = false;
    try {
        reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {}

    /* ---------------- language sync for new blocks ---------------- */
    function syncLang(lang) {
        var nodes = document.querySelectorAll('[data-en]');
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            if (!el.hasAttribute('data-tr')) el.setAttribute('data-tr', el.textContent);
            el.textContent = lang === 'en' ? el.getAttribute('data-en') : el.getAttribute('data-tr');
        }
    }
    function currentLang() {
        return window.XENOX_LANG === 'en' ? 'en' : 'tr';
    }
    document.addEventListener('xenox:lang', function (ev) {
        syncLang(ev && ev.detail ? ev.detail.lang : currentLang());
    });
    syncLang(currentLang());

    /* ---------------- hero particle field ---------------- */
    function initParticles() {
        var canvas = document.getElementById('wowParticles');
        if (!canvas || reduceMotion) return;

        var ctx = canvas.getContext('2d');
        if (!ctx) return;

        var host = canvas.parentElement;
        var dots = [];
        var w = 0;
        var h = 0;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var pointer = { x: -999, y: -999 };
        var accent = '#ffffff';

        function readAccent() {
            var v = getComputedStyle(document.documentElement).getPropertyValue('--accent');
            accent = (v || '#ffffff').trim() || '#ffffff';
        }

        function resize() {
            var rect = host.getBoundingClientRect();
            w = Math.max(1, rect.width);
            h = Math.max(1, rect.height);
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            canvas.style.width = w + 'px';
            canvas.style.height = h + 'px';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            var target = Math.min(90, Math.max(28, Math.round((w * h) / 17000)));
            dots.length = 0;
            for (var i = 0; i < target; i++) {
                dots.push({
                    x: Math.random() * w,
                    y: Math.random() * h,
                    vx: (Math.random() - 0.5) * 0.32,
                    vy: (Math.random() - 0.5) * 0.32,
                    r: Math.random() * 1.6 + 0.6
                });
            }
        }

        function frame() {
            ctx.clearRect(0, 0, w, h);

            for (var i = 0; i < dots.length; i++) {
                var d = dots[i];
                d.x += d.vx;
                d.y += d.vy;

                if (d.x < -20) d.x = w + 20;
                if (d.x > w + 20) d.x = -20;
                if (d.y < -20) d.y = h + 20;
                if (d.y > h + 20) d.y = -20;

                // gentle pointer repel
                var pdx = d.x - pointer.x;
                var pdy = d.y - pointer.y;
                var pd = Math.sqrt(pdx * pdx + pdy * pdy);
                if (pd < 130 && pd > 0.01) {
                    var f = (130 - pd) / 130 * 0.9;
                    d.x += (pdx / pd) * f;
                    d.y += (pdy / pd) * f;
                }

                ctx.beginPath();
                ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
                ctx.fillStyle = accent;
                ctx.globalAlpha = 0.45;
                ctx.fill();
            }

            // constellation links
            ctx.globalAlpha = 1;
            for (var a = 0; a < dots.length; a++) {
                for (var b = a + 1; b < dots.length; b++) {
                    var dx = dots[a].x - dots[b].x;
                    var dy = dots[a].y - dots[b].y;
                    var dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 118) {
                        ctx.beginPath();
                        ctx.moveTo(dots[a].x, dots[a].y);
                        ctx.lineTo(dots[b].x, dots[b].y);
                        ctx.strokeStyle = accent;
                        ctx.globalAlpha = (1 - dist / 118) * 0.16;
                        ctx.lineWidth = 0.6;
                        ctx.stroke();
                    }
                }
            }

            requestAnimationFrame(frame);
        }

        host.addEventListener('pointermove', function (ev) {
            var rect = host.getBoundingClientRect();
            pointer.x = ev.clientX - rect.left;
            pointer.y = ev.clientY - rect.top;
        }, { passive: true });

        host.addEventListener('pointerleave', function () {
            pointer.x = -999;
            pointer.y = -999;
        }, { passive: true });

        readAccent();
        resize();
        frame();

        window.addEventListener('resize', resize, { passive: true });
        document.addEventListener('xenox:theme', readAccent);
    }

    /* ---------------- marquee: duplicate for seamless loop ---------------- */
    function initMarquee() {
        var tracks = document.querySelectorAll('.wow-marquee-track');
        for (var i = 0; i < tracks.length; i++) {
            var t = tracks[i];
            if (t.getAttribute('data-dup') === '1') continue;
            t.setAttribute('data-dup', '1');
            t.innerHTML = t.innerHTML + t.innerHTML;
        }
    }

    /* ---------------- animated stat counters ---------------- */
    function initCounters() {
        var nums = document.querySelectorAll('[data-count]');
        if (!nums.length) return;

        function run(el) {
            var target = parseFloat(el.getAttribute('data-count')) || 0;
            var prefix = el.getAttribute('data-prefix') || '';
            var suffix = el.getAttribute('data-suffix') || '';
            var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
            var start = performance.now();
            var dur = 1500;

            function finalText() {
                var text = decimals > 0 ? target.toFixed(decimals) : Math.round(target).toLocaleString('tr-TR');
                return prefix + text + suffix;
            }

            if (reduceMotion || document.hidden) {
                el.textContent = finalText();
                return;
            }

            function tick(now) {
                var p = Math.min(1, (now - start) / dur);
                var eased = 1 - Math.pow(1 - p, 3);
                var val = target * eased;
                var text = decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString('tr-TR');
                el.textContent = prefix + text + suffix;
                if (p < 1) requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
        }

        if (!('IntersectionObserver' in window)) {
            for (var i = 0; i < nums.length; i++) run(nums[i]);
            return;
        }

        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting && !en.target.getAttribute('data-counted')) {
                    en.target.setAttribute('data-counted', '1');
                    run(en.target);
                    io.unobserve(en.target);
                }
            });
        }, { threshold: 0.35 });

        for (var j = 0; j < nums.length; j++) io.observe(nums[j]);
    }

    /* ---------------- product card 3D tilt + cursor light ---------------- */
    function initTilt() {
        if (reduceMotion) return;
        if (window.matchMedia('(hover: none)').matches) return;

        var cards = document.querySelectorAll('.product-card');
        Array.prototype.forEach.call(cards, function (card) {
            card.addEventListener('pointermove', function (ev) {
                var rect = card.getBoundingClientRect();
                var px = (ev.clientX - rect.left) / rect.width;
                var py = (ev.clientY - rect.top) / rect.height;
                card.style.setProperty('--ry', ((px - 0.5) * 9).toFixed(2) + 'deg');
                card.style.setProperty('--rx', ((0.5 - py) * 9).toFixed(2) + 'deg');
                card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
                card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
            }, { passive: true });

            card.addEventListener('pointerleave', function () {
                card.style.removeProperty('--ry');
                card.style.removeProperty('--rx');
                card.style.setProperty('--mx', '100%');
                card.style.setProperty('--my', '0%');
            }, { passive: true });
        });
    }

    /* ---------------- hero console parallax ---------------- */
    function initHeroParallax() {
        if (reduceMotion) return;
        var hero = document.querySelector('.home-hero');
        var consoleEl = document.querySelector('.hero-console');
        if (!hero || !consoleEl) return;

        hero.addEventListener('pointermove', function (ev) {
            var rect = hero.getBoundingClientRect();
            var px = (ev.clientX - rect.left) / rect.width - 0.5;
            var py = (ev.clientY - rect.top) / rect.height - 0.5;
            consoleEl.style.transform = 'translate3d(' + (px * 12).toFixed(2) + 'px,' + (py * 10).toFixed(2) + 'px,0)';
        }, { passive: true });

        hero.addEventListener('pointerleave', function () {
            consoleEl.style.transform = '';
        }, { passive: true });
    }

    /* ---------------- back to top ---------------- */
    function initBackToTop() {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wow-top';
        btn.setAttribute('aria-label', 'Yukarı çık');
        btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>';
        document.body.appendChild(btn);

        btn.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        });

        var visible = false;
        function onScroll() {
            var show = window.scrollY > 500;
            if (show !== visible) {
                visible = show;
                btn.classList.toggle('show', show);
            }
        }
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    /* ---------------- boot ---------------- */
    function boot() {
        initMarquee();
        initCounters();
        initParticles();
        initTilt();
        initHeroParallax();
        initBackToTop();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
        boot();
    }
})();
