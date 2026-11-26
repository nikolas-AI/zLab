from pathlib import Path
root = Path(__file__).parent / 'dist'
p = root / 'index.html'
s = p.read_text(encoding='utf-8-sig')
if '\u00e2\u20ac' in s:
    s = s.encode('cp1252').decode('utf-8')
s = s.replace('<dialog id="sheet">', '<dialog id="sheet" aria-labelledby="sheet-label">')
p.write_text(s, encoding='utf-8')
p = root / 'app.js'
s = p.read_text(encoding='utf-8')
s = s.replace("const relevant=projects.filter(p=>/gradient|annotation|UI4ANOT/i.test(p.name));", "const relevant=projects.filter(p=>/gradient|annotation|UI4ANOT/i.test(p.name));")
s = s.replace(";document.querySelector('#art-prev').onclick", ";content.insertAdjacentHTML('beforeend','<p class=\"muted\">Artists I return to: Katsushika Hokusai, Vincent van Gogh, Leonardo da Vinci, Claude Monet, Ren\u00e9 Magritte, Raphael, Gustave Courbet, and James McNeill Whistler.</p>');document.querySelector('#art-prev').onclick")
p.write_text(s, encoding='utf-8')
print('UTF-8 text, dialog label, and selected artists updated.')
