"""pandatechie static site generator — v2 design.

Run:  python3 build.py        (needs: pip install markdown)
Reads posts from content-source/archive/*.md, writes the site to site-build/.
All templates live in this file; styles in assets/site.css, behaviour in assets/site.js.
"""
import os, json, re, glob, math, shutil, html as html_lib
from datetime import datetime
import markdown as md_lib

ROOT = os.path.dirname(os.path.abspath(__file__))
CONTENT = os.path.join(ROOT, 'content-source/archive')
OUT = os.path.join(ROOT, 'site-build')
ASSETS = os.path.join(ROOT, 'assets')
POSTS_PER_PAGE = 12
BUILD = datetime.now().strftime('%Y%m%d%H%M%S')
CALENDLY = 'https://calendly.com/summon_panda'
EMAIL = 'mailto:dudejaraghav@gmail.com'

CATEGORY_META = [
    ("cryptocurrency", "Cryptocurrency", "Bitcoin, blockchain and the wider crypto ecosystem. The site's original beat.", False),
    ("technology-trends", "Technology trends", "Consumer tech, apps and everyday digital life.", False),
    ("ai", "AI", "Applied AI in the enterprise. Practical notes, not hype.", True),
    ("change-management", "Change management", "How organisations actually adopt new systems and processes.", True),
    ("uncategorized", "Uncategorized", "Early posts and one-offs that don't fit elsewhere.", False),
]

def esc(s): return html_lib.escape(s or '', quote=True)

def slugify_category(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')

def category_of(p):
    cats = p.get('categories') or []
    return cats[0] if cats else 'Uncategorized'

def fmt_date(d):
    try:
        return datetime.strptime(d, '%Y-%m-%d').strftime('%-d %b %Y')
    except Exception:
        return d or ''

def parse_frontmatter(text):
    parts = text.split('---', 2)
    fm, body = {}, parts[2]
    for line in parts[1].strip().split('\n'):
        if ':' not in line:
            continue
        key, val = line.split(':', 1)
        key, val = key.strip(), val.strip()
        if val.startswith('[') and val.endswith(']'):
            fm[key] = json.loads(val)
        elif val.startswith('"') and val.endswith('"'):
            fm[key] = val[1:-1]
        elif val in ('true', 'false'):
            fm[key] = (val == 'true')
        else:
            fm[key] = val
    return fm, body.strip()

def load_posts():
    posts = []
    for path in glob.glob(os.path.join(CONTENT, '*.md')):
        with open(path, encoding='utf-8') as f:
            fm, body = parse_frontmatter(f.read())
        fm['html'] = md_lib.markdown(body, extensions=['fenced_code', 'tables'])
        txt = re.sub(r'!\[[^\]]*\]\([^)]*\)', '', body)
        txt = re.sub(r'\[([^\]]*)\]\([^)]*\)', r'\1', txt)
        txt = re.sub(r'https?://\S+', '', txt)
        src = re.sub(r'\s+', ' ', re.sub(r'[#*`>_\[\]]', '', txt)).strip()
        fm['excerpt'] = (src[:160].rstrip() + '…') if len(src) > 160 else src
        posts.append(fm)
    posts.sort(key=lambda p: p.get('date', ''), reverse=True)
    return posts

# ---------------------------------------------------------------- shell
SOCIALS = [
    ('GitHub', 'https://github.com/pandatechie'),
    ('LinkedIn', 'https://linkedin.com/in/rgvd'),
    ('Instagram', 'https://instagram.com/pandatechie.crypto'),
    ('X', 'https://twitter.com/pandatechie_'),
    ('Calendly', CALENDLY),
    ('Email', EMAIL),
]

def page_shell(title, body, description="Raghav. Digital transformation, sales force effectiveness and writing. Humans are the bottleneck.", active="home", path="/"):
    def link(href, label, key):
        cur = ' aria-current="page"' if key == active else ''
        return f'<a href="{href}"{cur}>{label}</a>'
    socials = ''.join(f'<a href="{u}" target="_blank" rel="noopener">{n}</a>' for n, u in SOCIALS)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(description)}">
<meta name="theme-color" content="#0a0d14">
<script>try{{if(localStorage.getItem('theme')==='light')document.documentElement.setAttribute('data-theme','light')}}catch(e){{}}</script>
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(description)}">
<meta property="og:type" content="website">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Geist+Mono:wght@400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v={BUILD}">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<canvas id="field" aria-hidden="true"></canvas>
<div class="tally tag" aria-live="polite" hidden></div>
<button class="theme-btn" type="button" aria-label="Switch to light mode" title="Switch theme">
<svg class="i-moon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
<svg class="i-sun" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
</button>
<header class="nav">
<div class="wrap">
<a href="/" class="logo">pandatechie <small>aka Raghav</small></a>
<button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav-links">Menu</button>
<nav class="nav-links" id="nav-links" aria-label="Main">
{link('/', 'Home', 'home')}
{link('/archive/', 'Log', 'archive')}
{link('/about/', 'About', 'about')}
<a class="btn" href="{CALENDLY}" target="_blank" rel="noopener">Book a call</a>
</nav>
</div>
</header>
<main id="main">
{body}
</main>
<footer class="foot-site" id="contact-footer">
<div class="wrap">
<div>
<div class="h3">pandatechie</div>
<p class="tag note">© {datetime.now().year} Raghav. The misanthropy is a bit. The automation is not.</p>
</div>
<nav class="links" aria-label="Elsewhere">{socials}</nav>
</div>
</footer>
<script src="/assets/site.js?v={BUILD}" defer></script>
</body>
</html>"""

def write(rel, html):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(html)

# ---------------------------------------------------------------- bits
CAT_COLOR = {"cryptocurrency":"legacy","technology-trends":"machine","ai":"ok","change-management":"human"}
def cat_class(name):
    return 'c-' + CAT_COLOR.get(slugify_category(name), 'none')

def post_card(p):
    cat = category_of(p)
    return f"""<a class="card {cat_class(cat)}" href="/archive/{p['slug']}/">
<span class="tag cat"><i class="dot"></i>{esc(cat.lower())}</span>
<h3 class="h3">{esc(p['title'])}</h3>
<p>{esc(p.get('excerpt',''))}</p>
<div class="foot"><span class="tag">{fmt_date(p.get('date',''))}</span><span class="tag">Read →</span></div>
</a>"""

def pagination(page_num, pages, base):
    if pages <= 1:
        return ''
    prev = nxt = ''
    if page_num > 1:
        href = base if page_num == 2 else f'{base}page/{page_num-1}/'
        prev = f'<a href="{href}">← Newer</a>'
    if page_num < pages:
        nxt = f'<a href="{base}page/{page_num+1}/">Older →</a>'
    return f'<nav class="pager" aria-label="Pages">{prev}<span class="tag">Page {page_num} of {pages}</span>{nxt}</nav>'

def page_head(tag, title, lede=''):
    l = f'<p class="lede">{lede}</p>' if lede else ''
    return f'<section class="page-head"><div class="wrap"><span class="tag">{tag}</span><h1 class="h1">{title}</h1>{l}</div></section>'

# ---------------------------------------------------------------- pages
def render_archive_hub(posts):
    groups = {}
    for p in posts:
        groups.setdefault(slugify_category(category_of(p)), []).append(p)
    cards = ''
    for slug, name, desc, _ in CATEGORY_META:
        n = len(groups.get(slug, []))
        if n:
            cards += f"""<a class="card {cat_class(slug)}" href="/archive/category/{slug}/">
<span class="tag cat"><i class="dot"></i>{n} post{'s' if n != 1 else ''}</span>
<h2 class="h3">{name}</h2><p>{desc}</p>
<div class="foot"><span class="tag">Open</span><span class="tag">→</span></div></a>"""
        else:
            cards += f"""<div class="card soon">
<span class="tag"><b>[</b> queued <b>]</b></span>
<h2 class="h3">{name}</h2><p>{desc}</p>
<div class="foot"><span class="tag">Coming soon</span><span></span></div></div>"""
    body = page_head('[ the log ]', f'{len(posts)} posts, sorted by topic', '<a class="link" href="/archive/all/">Browse everything, newest first <span>→</span></a>')
    body += f'<section class="listing"><div class="wrap"><div class="cards">{cards}</div></div></section>'
    write('archive/index.html', page_shell('The log | Raghav', body, active='archive'))

def render_listing(posts, base, rel_base, heading_tag, heading, title, back=True):
    pages = max(1, math.ceil(len(posts) / POSTS_PER_PAGE))
    for n in range(1, pages + 1):
        chunk = posts[(n-1)*POSTS_PER_PAGE:n*POSTS_PER_PAGE]
        cards = ''.join(post_card(p) for p in chunk)
        body = page_head(heading_tag, heading)
        body += f'<section class="listing"><div class="wrap"><a class="back" href="/archive/">← All categories</a><div class="cards">{cards}</div>{pagination(n, pages, base)}</div></section>'
        rel = f'{rel_base}/index.html' if n == 1 else f'{rel_base}/page/{n}/index.html'
        write(rel, page_shell(title if n == 1 else f'{title} (page {n})', body, active='archive'))

def render_category_listings(posts):
    groups = {}
    for p in posts:
        s = slugify_category(category_of(p))
        groups.setdefault(s, {'name': category_of(p), 'posts': []})['posts'].append(p)
    for slug, g in groups.items():
        render_listing(g['posts'], f'/archive/category/{slug}/', f'archive/category/{slug}',
                       '[ category ]', esc(g['name']), f"{g['name']} | The log | Raghav")

def render_archive_all(posts):
    render_listing(posts, '/archive/all/', 'archive/all', '[ everything, newest first ]', f'{len(posts)} posts, 2020 to now', 'All posts | Raghav')

def render_post(p):
    cats = ' '.join(f'<span class="tag cat {cat_class(c)}"><i class="dot"></i>{esc(c.lower())}</span>' for c in p.get('categories', []))
    legacy = ''
    if p.get('archive'):
        legacy = f'<div class="legacy">Published {fmt_date(p.get("date",""))} in the site\'s earlier chapter as a crypto and Web3 blog. Kept as written, for the record.</div>'
    cover = f'<img class="cover" src="{esc(p["cover_image"])}" alt="" loading="lazy" onerror="this.remove()">' if p.get('cover_image') else ''
    body = f"""<article class="post"><div class="wrap"><div class="col">
<a class="back" href="/archive/">← Back to the log</a>
<div class="meta">{cats}<span class="tag">{fmt_date(p.get('date',''))}</span></div>
<h1>{esc(p['title'])}</h1>
{legacy}{cover}
<div class="prose">{p['html']}</div>
<section class="reply">
<span class="tag"><b>[</b> your turn <b>]</b></span>
<h2 class="h3">Disagree? Good. Say so below</h2>
<p class="sec">Comments sign in with GitHub. Prefer quiet? <a href="mailto:dudejaraghav@gmail.com?subject={esc('Re: ' + p['title'])}">Email me</a> or <a href="https://www.linkedin.com/sharing/share-offsite/?url=https://pandatechie.xyz/archive/{p['slug']}/" target="_blank" rel="noopener">argue on LinkedIn</a>.</p>
<div class="comments"><script src="https://utteranc.es/client.js" repo="pandatechie/pandatechie-site" issue-term="pathname" label="comment" theme="github-dark" crossorigin="anonymous" async></script></div>
</section>
</div></div></article>"""
    write(f"archive/{p['slug']}/index.html", page_shell(f"{p['title']} | Raghav", body, description=p.get('excerpt', ''), active='archive'))

HOME = """
<section class="hero">
<div class="wrap">
<div data-enter>
<span class="tag"><b class="hu">[</b> <span class="hu">human</span>: deprecated <b class="hu">]</b></span>
<h1 class="h1"><span class="strike hu">Humans</span> are the bottleneck.<br><span class="dim">I automate around them.</span></h1>
<p class="lede">I'm Raghav. I lead digital transformation and sales force effectiveness in pharma, after stints in telecom and auto. Every process I touch ends up with fewer people in it. This site is the post-mortem.</p>
<div class="actions">
<a class="btn" href="/archive/">Read the log</a>
<a class="link" href="__CALENDLY__" target="_blank" rel="noopener">Book a call <span>→</span></a>
</div>
</div>
<div class="portrait"><picture><source srcset="/assets/raghav-cutout.webp" type="image/webp"><img src="/assets/raghav-cutout.png" alt="Raghav" width="960" height="1200"></picture></div>
</div>
</section>

<section class="section">
<div class="wrap">
<div class="section-head"><div><span class="tag">[ track record ]</span><h2 class="h2">The numbers, for the record</h2></div></div>
<div class="ledger">
<div class="k-legacy"><div class="fig" data-val="__ARCHIVE_COUNT__">__ARCHIVE_COUNT__</div><p>posts written since 2020</p></div>
<div class="k-human"><div class="fig" data-val="50+">50+</div><p>cohorts of humans facilitated</p></div>
<div class="k-ok"><div class="fig" data-val="9.2">9.2</div><p>average rating, from humans</p></div>
<div class="k-machine"><div class="fig" data-val="3">3</div><p>industries with the same bottleneck</p></div>
</div>
</div>
</section>

<section class="section">
<div class="wrap">
<div class="section-head"><div><span class="tag">[ what i do ]</span><h2 class="h2">What I do</h2></div></div>
<ul class="rows">
<li class="k-machine"><i class="dot"></i><h3 class="h3">Process and digital work</h3><p>Closing the gap between how work is supposed to happen and how it actually does. Usually the gap is a person.</p></li>
<li class="k-human"><i class="dot"></i><h3 class="h3">Facilitation</h3><p>Cohorts and workshops, 50+ so far, rated 9.2. Yes, I teach humans. Someone has to explain how to hand the work over.</p></li>
<li class="k-legacy"><i class="dot"></i><h3 class="h3">Writing</h3><p>Notes on technology, process and whatever is breaking somewhere interesting.</p></li>
<li class="k-ok"><i class="dot"></i><h3 class="h3">Cross-industry view</h3><p>Telecom, auto, pharma. The same operating problem in different clothes. The clothes had people in them.</p></li>
</ul>
</div>
</section>

<section class="section">
<div class="wrap">
<div class="section-head"><div><span class="tag">[ the route so far ]</span><h2 class="h2">Telecom, auto, pharma</h2></div><a class="link" href="/about/">Read the full story <span>→</span></a></div>
<ul class="rows">
<li class="k-none"><span class="tag">past</span><h3 class="h3">Vodafone</h3><p>Telecom. Cut my teeth on scale, across a distributed field organisation.</p></li>
<li class="k-none"><span class="tag">past</span><h3 class="h3">CEAT Tyres</h3><p>Auto. Carried that discipline into channel and dealer performance systems.</p></li>
<li class="k-ok"><span class="tag live"><i class="dot"></i>now</span><h3 class="h3">RPG Life Sciences</h3><p>Pharma, now. Heading digital, innovation and sales force effectiveness.</p></li>
</ul>
</div>
</section>

<section class="section" id="evidence">
<div class="wrap">
<div class="section-head"><div><span class="tag"><b>[</b> field evidence <b>]</b></span><h2 class="h2">Rooms I've been let into</h2></div><p class="sec ev-lede">Stages, panels, columns and one podcast. For someone who wants humans replaced, I spend a lot of time talking to them.</p></div>
<div class="ev-grid"><figure class="ev ev-a k-human"><img src="/assets/forums/summit.webp" alt="Raghav speaking on a panel at the Pharma SFE Summit" width="1600" height="1066" loading="lazy" decoding="async"><figcaption><span class="tag"><i class="dot"></i>panel</span><span class="cap">Pharma SFE Summit and Awards. Arguing about where the field force goes next</span></figcaption></figure><figure class="ev ev-b k-legacy"><img src="/assets/forums/toi.webp" alt="Times of India column by Raghav: Can AI double up as pediatrician?" width="1000" height="903" loading="lazy" decoding="async"><figcaption><span class="tag"><i class="dot"></i>the times of india</span><span class="cap">Living with AI: can AI double up as a pediatrician?</span></figcaption></figure><figure class="ev ev-f k-human"><img src="/assets/forums/tanmay.webp" alt="Raghav with creator Tanmay Bhat" width="1000" height="918" loading="lazy" decoding="async"><figcaption><span class="tag"><i class="dot"></i>off stage</span><span class="cap">With Tanmay Bhat. Proof I share frames with humans</span></figcaption></figure><figure class="ev ev-g k-ok"><img src="/assets/forums/bootcamp.webp" alt="Raghav presenting at the Bybit and Crypto Tribe bootcamp" width="1000" height="667" loading="lazy" decoding="async"><figcaption><span class="tag"><i class="dot"></i>bootcamp</span><span class="cap">Bybit × Crypto Tribe, 2022</span></figcaption></figure><figure class="ev ev-d k-machine"><img src="/assets/forums/podcast.webp" alt="Raghav hosting the Nephro Podcast" width="1400" height="1047" loading="lazy" decoding="async"><figcaption><span class="tag"><i class="dot"></i>podcast host</span><span class="cap">Nephro Podcast by RPG Life Sciences</span></figcaption></figure><figure class="ev ev-c k-human"><img src="/assets/forums/spjimr.webp" alt="Raghav taking a session at SPJIMR" width="1600" height="883" loading="lazy" decoding="async"><figcaption><span class="tag"><i class="dot"></i>lecture</span><span class="cap">SPJIMR. A full hall, and a robot on the slide</span></figcaption></figure><figure class="ev ev-e k-legacy"><img src="/assets/forums/rpgcom.webp" alt="RPGCOM magazine article by Raghav" width="1000" height="880" loading="lazy" decoding="async"><figcaption><span class="tag"><i class="dot"></i>rpgcom 2026</span><span class="cap">A day in the life of a Chief Digital Officer</span></figcaption></figure>
</div>
</div>
</section>

<section class="thesis">
<div class="wrap"><p>Most of what breaks in a company isn't the technology. <em>It's what happens after it ships.</em> <span class="hu">Mostly, it's people.</span></p></div>
</section>

<section class="section">
<div class="wrap">
<div class="section-head"><div><span class="tag">[ the log ]</span><h2 class="h2">Writing, new and old</h2></div><a class="link" href="/archive/">Full log <span>→</span></a></div>
<div class="cards">__LOG_CARDS__</div>
</div>
</section>

<section class="section" id="questions">
<div class="wrap">
<div class="section-head"><div><span class="tag"><b>[</b> open questions <b>]</b></span><h2 class="h2">Things I haven't settled. Argue with me</h2></div></div>
<div class="qs"><form class="q k-human reply-form" data-question="In the future of work, who manages the agents, their work and their structure: the CHRO or the CDO?">
<span class="tag"><i class="dot"></i>q.01</span>
<p>In the future of work, who manages the agents, their work and their structure: the CHRO or the CDO?</p>
<button type="button" class="link open-reply">Answer this <span>→</span></button>
<div class="reply-body">
<label class="sr" for="a-q.01">Your answer</label>
<textarea id="a-q.01" name="answer" rows="4" placeholder="Your take" required maxlength="2000"></textarea>
<input name="email" type="email" placeholder="Email, if you want a reply" autocomplete="email">
<input class="hp" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">
<div class="reply-actions"><button class="btn" type="submit">Send</button><span class="status tag" role="status"></span></div>
</div>
</form><form class="q k-machine reply-form" data-question="If a bot reads and writes your emails and suggests your next best action, who is working for whom?">
<span class="tag"><i class="dot"></i>q.02</span>
<p>If a bot reads and writes your emails and suggests your next best action, who is working for whom?</p>
<button type="button" class="link open-reply">Answer this <span>→</span></button>
<div class="reply-body">
<label class="sr" for="a-q.02">Your answer</label>
<textarea id="a-q.02" name="answer" rows="4" placeholder="Your take" required maxlength="2000"></textarea>
<input name="email" type="email" placeholder="Email, if you want a reply" autocomplete="email">
<input class="hp" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">
<div class="reply-actions"><button class="btn" type="submit">Send</button><span class="status tag" role="status"></span></div>
</div>
</form><form class="q k-ok reply-form" data-question="Which job in your company would nobody notice disappearing for a month?">
<span class="tag"><i class="dot"></i>q.03</span>
<p>Which job in your company would nobody notice disappearing for a month?</p>
<button type="button" class="link open-reply">Answer this <span>→</span></button>
<div class="reply-body">
<label class="sr" for="a-q.03">Your answer</label>
<textarea id="a-q.03" name="answer" rows="4" placeholder="Your take" required maxlength="2000"></textarea>
<input name="email" type="email" placeholder="Email, if you want a reply" autocomplete="email">
<input class="hp" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">
<div class="reply-actions"><button class="btn" type="submit">Send</button><span class="status tag" role="status"></span></div>
</div>
</form></div>
<form class="ask reply-form" id="ask" data-question="Ask me anything">
<label for="ask-q" class="tag">Or ask me anything. A human will read it, unfortunately</label>
<div class="ask-row"><input id="ask-q" name="answer" type="text" placeholder="Your question" autocomplete="off" required maxlength="2000"><input name="email" type="email" placeholder="Email, if you want a reply" autocomplete="email"><button class="btn" type="submit">Send</button></div>
<input class="hp" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">
<span class="status tag" role="status"></span>
</form>
</div>
</section>

<section class="close" id="contact">
<div class="wrap">
<span class="tag">[ contact ]</span>
<h2 class="h2" style="margin-top:16px">Want fewer people in your process?</h2>
<p class="lede">Sales force strategy, a digital rollout, or a cohort that needs facilitating. Start a conversation.</p>
<div class="actions"><a class="btn" href="__CALENDLY__" target="_blank" rel="noopener">Book a call</a><a class="btn ghost" href="__EMAIL__">Email Raghav</a></div>
</div>
</section>
"""

def render_homepage(posts):
    featured = [p for p in posts if p.get('featured')]
    if featured:
        preview = featured[:3]
    else:
        preview = ([p for p in posts if not p.get('archive')][:1] + [p for p in posts if p.get('archive')][:2])[:3]
    tpl = (HOME.replace('__LOG_CARDS__', ''.join(post_card(p) for p in preview))
               .replace('__ARCHIVE_COUNT__', str(len(posts)))
               .replace('__CALENDLY__', CALENDLY).replace('__EMAIL__', EMAIL))
    write('index.html', page_shell('Raghav | Humans are the bottleneck', tpl, active='home'))

ABOUT = """
<section class="page-head"><div class="wrap">
<span class="tag"><b>[</b> digital transformation and sfe <b>]</b></span>
<h1 class="h1">I build systems and write down what breaks them</h1>
</div></section>
<div class="wrap about-grid">
<div class="body">
<p>Technology has always been my first love. While the entire world was flexing on their first iPhone purchase, I was busy jailbreaking them for money. Ever since, I've made it a mission to fiddle with every new technology in much more serious ways.</p>
<p>That instinct carried across three industries: <strong>telecom at Vodafone, auto at CEAT Tyres</strong>, and now <strong>pharma</strong>, where I lead sales force effectiveness, digital transformation and innovation at RPG Life Sciences.</p>
<p>The pattern is the same everywhere. The technology works. What fails is the step where a person has to remember, re-type, forward or approve. So I remove the step, and I write down what that taught me.</p>
<div class="note-box"><p><strong>A note on the name.</strong> This site started as pandatechie, a blog on Bitcoin, blockchain and the wider tech ecosystem, with __ARCHIVE_COUNT__ posts published since 2020. The name and the archive aren't going anywhere. They're kept in full in <a href="/archive/">the log</a>. What changed is the focus: the front door now leads with the writing and facilitation work that became the main thing.</p></div>
</div>
<div><div class="portrait"><picture><source srcset="/assets/raghav-cutout.webp" type="image/webp"><img src="/assets/raghav-cutout.png" alt="Raghav" width="960" height="1200"></picture></div></div>
</div>
<section class="section" style="border-top:1px solid var(--line)">
<div class="wrap">
<div class="ledger">
<div><div class="fig" data-val="__ARCHIVE_COUNT__">__ARCHIVE_COUNT__</div><p>posts since 2020</p></div>
<div><div class="fig" data-val="50+">50+</div><p>cohorts, 9.2 average rating</p></div>
<div><div class="fig" data-val="3">3</div><p>industries: telecom, auto, pharma</p></div>
<div><div class="fig" data-val="0">0</div><p>manual steps I'm proud of</p></div>
</div>
</div>
</section>
"""

def render_about(posts):
    tpl = ABOUT.replace('__ARCHIVE_COUNT__', str(len(posts)))
    write('about/index.html', page_shell('About | Raghav', tpl, active='about'))

def render_404():
    body = f"""<section class="nf"><div class="wrap">
<span class="tag"><b>[</b> error 404 <b>]</b></span>
<h1 class="h1">Nothing here.<br><span class="muted">A human probably moved it.</span></h1>
<div class="actions"><a class="btn" href="/">Back to the front page</a></div>
</div></section>"""
    write('404.html', page_shell('Page not found | Raghav', body, active=''))

def copy_static_assets():
    dst = os.path.join(OUT, 'assets')
    os.makedirs(dst, exist_ok=True)
    skip = {'tailwind-config.js'}
    for fname in os.listdir(ASSETS):
        if fname in skip:
            continue
        src = os.path.join(ASSETS, fname)
        if os.path.isdir(src):
            shutil.copytree(src, os.path.join(dst, fname), dirs_exist_ok=True)
        else:
            shutil.copy2(src, os.path.join(dst, fname))

def main():
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    posts = load_posts()
    print(f"Loaded {len(posts)} posts")
    render_archive_hub(posts)
    render_category_listings(posts)
    render_archive_all(posts)
    for p in posts:
        render_post(p)
    render_homepage(posts)
    render_about(posts)
    render_404()
    copy_static_assets()
    print("Build complete ->", OUT)

if __name__ == '__main__':
    main()
