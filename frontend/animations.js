(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const counterAnimations = new WeakMap();
    let chartObserver;
    let chartMutations;

    function animateCounter(element, target, formatter, duration = 850) {
        if (!element) {
            return;
        }

        const previousAnimation = counterAnimations.get(element);
        if (previousAnimation) {
            cancelAnimationFrame(previousAnimation);
        }

        const endValue = Number(target) || 0;
        const startValue = Number(element.dataset.motionValue) || 0;
        element.dataset.motionValue = String(endValue);

        if (reducedMotion.matches || startValue === endValue) {
            element.textContent = formatter(endValue);
            return;
        }

        const startTime = performance.now();
        const update = currentTime => {
            const progress = Math.min((currentTime - startTime) / duration, 1);
            const easedProgress = 1 - Math.pow(1 - progress, 3);
            const currentValue = startValue + (endValue - startValue) * easedProgress;

            element.textContent = formatter(currentValue);

            if (progress < 1) {
                counterAnimations.set(element, requestAnimationFrame(update));
            } else {
                counterAnimations.delete(element);
                element.textContent = formatter(endValue);
            }
        };

        counterAnimations.set(element, requestAnimationFrame(update));
    }

    function revealPageSections() {
        const selectors = [
            '.landing-nav',
            '.hero-copy',
            '.preview',
            '.section-head',
            '.feature',
            '.premium',
            '.cta',
            '.footer',
            '.auth-card',
            '.auth-legal',
            '.topbar',
            '.page-heading',
            '.stats-grid > *',
            '.dashboard-grid > *',
            '.transactions',
            '.report-premium',
            '.period-row',
            '.summary > *',
            '.report-chart-panel',
            '.report-table-panel',
            '.report-history-panel'
        ];
        const elements = [...document.querySelectorAll(selectors.join(','))]
            .filter(element => !element.closest('[hidden]'));

        if (reducedMotion.matches || !('IntersectionObserver' in window)) {
            elements.forEach(element => element.classList.add('motion-visible'));
            return;
        }

        const groups = new Map();
        elements.forEach(element => {
            const group = element.parentElement;
            const index = groups.get(group) || 0;
            groups.set(group, index + 1);
            element.style.setProperty('--motion-delay', `${Math.min(index * 65, 260)}ms`);
            element.classList.add('motion-reveal');
        });

        const revealObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('motion-visible');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.12,
            rootMargin: '0px 0px -24px 0px'
        });

        elements.forEach(element => revealObserver.observe(element));
    }

    function animateChart(svg) {
        if (svg.dataset.motionPlayed === 'true') {
            return;
        }
        svg.dataset.motionPlayed = 'true';

        const line = svg.querySelector('.chart-line');
        if (line && typeof line.getTotalLength === 'function') {
            const length = line.getTotalLength();
            line.style.strokeDasharray = String(length);
            line.style.strokeDashoffset = String(length);

            if (!reducedMotion.matches && typeof line.animate === 'function') {
                line.animate([
                    { strokeDashoffset: length },
                    { strokeDashoffset: 0 }
                ], {
                    duration: 1050,
                    easing: 'cubic-bezier(.22, 1, .36, 1)',
                    fill: 'forwards'
                });
            } else {
                line.style.strokeDashoffset = '0';
            }
        }

        const area = svg.querySelector('.chart-area');
        if (area && !reducedMotion.matches && typeof area.animate === 'function') {
            area.animate([
                { opacity: 0 },
                { opacity: getComputedStyle(area).opacity || 0.1 }
            ], {
                duration: 850,
                delay: 150,
                easing: 'ease-out',
                fill: 'forwards'
            });
        }

        svg.querySelectorAll('.chart-point').forEach((point, index) => {
            if (!reducedMotion.matches && typeof point.animate === 'function') {
                point.animate([
                    { opacity: 0, transform: 'scale(.5)' },
                    { opacity: 1, transform: 'scale(1)' }
                ], {
                    duration: 280,
                    delay: 560 + index * 55,
                    easing: 'cubic-bezier(.2, .8, .2, 1)',
                    fill: 'both'
                });
            }
        });

        svg.querySelectorAll('[data-chart-bar]').forEach((bar, index) => {
            if (!reducedMotion.matches && typeof bar.animate === 'function') {
                bar.animate([
                    { transform: 'scaleY(0)', opacity: 0 },
                    { transform: 'scaleY(1)', opacity: 1 }
                ], {
                    duration: 650,
                    delay: index * 45,
                    easing: 'cubic-bezier(.22, 1, .36, 1)',
                    fill: 'both'
                });
            }
        });

        addChartTooltips(svg);
    }

    function addChartTooltips(svg) {
        if (!finePointer.matches || svg.dataset.tooltipsAdded === 'true') {
            return;
        }
        svg.dataset.tooltipsAdded = 'true';

        svg.querySelectorAll('.chart-point').forEach(point => {
            point.addEventListener('pointerenter', event => {
                const title = point.querySelector('title');
                if (!title) {
                    return;
                }

                let tooltip = document.querySelector('.motion-chart-tooltip');
                if (!tooltip) {
                    tooltip = document.createElement('div');
                    tooltip.className = 'motion-chart-tooltip';
                    tooltip.setAttribute('role', 'tooltip');
                    document.body.append(tooltip);
                }

                tooltip.textContent = title.textContent;
                tooltip.classList.add('visible');
                moveTooltip(tooltip, event);
            });

            point.addEventListener('pointermove', event => {
                const tooltip = document.querySelector('.motion-chart-tooltip');
                if (tooltip) {
                    moveTooltip(tooltip, event);
                }
            });

            point.addEventListener('pointerleave', () => {
                document.querySelector('.motion-chart-tooltip')?.classList.remove('visible');
            });
        });
    }

    function moveTooltip(tooltip, event) {
        tooltip.style.left = `${event.clientX + 12}px`;
        tooltip.style.top = `${event.clientY - 12}px`;
    }

    function watchCharts() {
        const processChart = svg => {
            if (!svg.matches('.chart-svg, .preview-chart svg')) {
                return;
            }
            if (reducedMotion.matches || !chartObserver) {
                animateChart(svg);
                return;
            }
            chartObserver.observe(svg);
        };

        if ('IntersectionObserver' in window) {
            chartObserver = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        animateChart(entry.target);
                        chartObserver.unobserve(entry.target);
                    }
                });
            }, {
                threshold: 0.2
            });
        } else {
            chartObserver = null;
        }

        document.querySelectorAll('.chart-svg, .preview-chart svg').forEach(processChart);

        // Watch for chart SVGs replaced after a real data or report-period update.
        if (!('MutationObserver' in window)) {
            return;
        }

        chartMutations = new MutationObserver(records => {
            records.forEach(record => {
                record.addedNodes.forEach(node => {
                    if (node.nodeType !== Node.ELEMENT_NODE) {
                        return;
                    }
                    if (node.matches('.chart-svg, .preview-chart svg')) {
                        processChart(node);
                    }
                    node.querySelectorAll?.('.chart-svg, .preview-chart svg')
                        .forEach(processChart);
                });
            });
        });

        document.querySelectorAll('#spendChart, #reportChart').forEach(container => {
            chartMutations.observe(container, {
                childList: true,
                subtree: true
            });
        });
    }

    function setupLandingMotion() {
        const landing = document.querySelector('.landing');
        if (!landing) {
            return;
        }

        splitHeadlineWords(landing.querySelector('.hero h1'));

        const demoCounters = landing.querySelectorAll('[data-demo-count]');
        demoCounters.forEach(element => {
            const value = Number(element.dataset.demoCount);
            animateCounter(element, value, amount =>
                `₹${Math.round(amount).toLocaleString('en-IN')}`, 1100);
        });

        if (!finePointer.matches || reducedMotion.matches) {
            return;
        }

        let pointerFrame = 0;
        let pointerX = 0;
        let pointerY = 0;

        // Batch pointer updates once per frame instead of updating styles on every event.
        landing.addEventListener('pointermove', event => {
            pointerX = event.clientX;
            pointerY = event.clientY;
            if (pointerFrame) {
                return;
            }
            pointerFrame = requestAnimationFrame(() => {
                landing.style.setProperty('--spotlight-x', `${pointerX}px`);
                landing.style.setProperty('--spotlight-y', `${pointerY}px`);
                pointerFrame = 0;
            });
        }, {
            passive: true
        });

        const preview = landing.querySelector('.preview');
        if (preview) {
            attachTilt(preview, 4);
        }

        landing.querySelectorAll('.feature').forEach(card => attachTilt(card, 3));
        landing.querySelectorAll('.btn-primary').forEach(attachMagnet);
    }

    function splitHeadlineWords(element) {
        if (!element) {
            return;
        }

        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const textNodes = [];
        while (walker.nextNode()) {
            if (walker.currentNode.textContent.trim()) {
                textNodes.push(walker.currentNode);
            }
        }

        let wordIndex = 0;
        textNodes.forEach(textNode => {
            const fragment = document.createDocumentFragment();
            const pieces = textNode.textContent.match(/\s+|[^\s]+/g) || [];
            pieces.forEach(piece => {
                if (/^\s+$/.test(piece)) {
                    fragment.append(document.createTextNode(piece));
                    return;
                }

                const word = document.createElement('span');
                word.className = 'motion-word';
                word.style.setProperty('--word-index', wordIndex);
                word.textContent = piece;
                fragment.append(word);
                wordIndex += 1;
            });
            textNode.replaceWith(fragment);
        });
    }

    function attachTilt(element, strength) {
        let frame = 0;
        let x = 0;
        let y = 0;

        element.addEventListener('pointermove', event => {
            const bounds = element.getBoundingClientRect();
            x = (event.clientX - bounds.left) / bounds.width - 0.5;
            y = (event.clientY - bounds.top) / bounds.height - 0.5;
            if (frame) {
                return;
            }
            frame = requestAnimationFrame(() => {
                element.style.setProperty('--tilt-x', `${x * strength}deg`);
                element.style.setProperty('--tilt-y', `${y * -strength}deg`);
                element.style.setProperty('--pointer-x', `${(x + 0.5) * 100}%`);
                element.style.setProperty('--pointer-y', `${(y + 0.5) * 100}%`);
                frame = 0;
            });
        }, {
            passive: true
        });

        element.addEventListener('pointerleave', () => {
            element.style.setProperty('--tilt-x', '0deg');
            element.style.setProperty('--tilt-y', '0deg');
        });
    }

    function attachMagnet(button) {
        let frame = 0;
        let x = 0;
        let y = 0;
        button.addEventListener('pointermove', event => {
            const bounds = button.getBoundingClientRect();
            x = (event.clientX - bounds.left - bounds.width / 2) * 0.08;
            y = (event.clientY - bounds.top - bounds.height / 2) * 0.08;
            if (frame) {
                return;
            }
            frame = requestAnimationFrame(() => {
                button.style.setProperty('--magnetic-x', `${x}px`);
                button.style.setProperty('--magnetic-y', `${y}px`);
                frame = 0;
            });
        }, {
            passive: true
        });

        button.addEventListener('pointerleave', () => {
            button.style.setProperty('--magnetic-x', '0px');
            button.style.setProperty('--magnetic-y', '0px');
        });
    }

    function enterRows(rows) {
        if (reducedMotion.matches || rows.some(row => typeof row.animate !== 'function')) {
            return;
        }

        rows.forEach((row, index) => {
            row.animate([
                { opacity: 0, transform: 'translateY(8px)' },
                { opacity: 1, transform: 'translateY(0)' }
            ], {
                duration: 260,
                delay: Math.min(index * 35, 280),
                easing: 'cubic-bezier(.22, 1, .36, 1)',
                fill: 'both'
            });
        });
    }

    function exitRow(row) {
        if (reducedMotion.matches || !row.animate) {
            return Promise.resolve();
        }

        const animation = row.animate([
            { opacity: 1, transform: 'translateX(0)', height: `${row.offsetHeight}px` },
            { opacity: 0, transform: 'translateX(12px)', height: '0px', margin: 0 }
        ], {
            duration: 190,
            easing: 'cubic-bezier(.4, 0, 1, 1)',
            fill: 'forwards'
        });

        return animation.finished.catch(() => undefined);
    }

    function shake(element) {
        if (!element || reducedMotion.matches || !element.animate) {
            return;
        }

        element.animate([
            { transform: 'translateX(0)' },
            { transform: 'translateX(-5px)' },
            { transform: 'translateX(4px)' },
            { transform: 'translateX(-2px)' },
            { transform: 'translateX(0)' }
        ], {
            duration: 260,
            easing: 'ease-out'
        });
    }

    function init() {
        revealPageSections();
        setupLandingMotion();
        watchCharts();
        pauseOffscreenAnimations();
        document.documentElement.classList.add('motion-ready');
    }

    function pauseOffscreenAnimations() {
        if (!('IntersectionObserver' in window)) {
            return;
        }

        const animatedElements = document.querySelectorAll('.orbit, .preview, .premium-banner');
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                entry.target.classList.toggle('motion-offscreen', !entry.isIntersecting);
            });
        });
        animatedElements.forEach(element => observer.observe(element));
    }

    window.expenseFlowMotion = {
        animateCounter,
        enterRows,
        exitRow,
        shake
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
