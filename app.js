(function () {
  var app = document.getElementById('app');

  function decodeCfg() {
    try {
      var h = location.hash.replace(/^#/, '');
      var m = h.match(/(?:^|&)c=([^&]+)/);
      if (!m) return null;
      var b = m[1].replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      return JSON.parse(decodeURIComponent(escape(atob(b))));
    } catch (e) { return null; }
  }

  var cfg = decodeCfg();
  if (!cfg || !cfg.d) {
    app.innerHTML = '<h2>Sem treino por aqui</h2><p class="aviso">Peça ao professor o seu link de treino. Ele é pessoal e já vem com os seus exercícios.</p>';
    return;
  }

  var KEY = 'supreme:' + location.hash;
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s) return s; } catch (e) {}
    return { dia: null, rascunho: {}, hist: [] };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  var st = load();
  if (!st.hist) st.hist = [];
  if (!st.rascunho) st.rascunho = {};

  var dias = Object.keys(cfg.d).filter(function (d) { return cfg.d[d] && cfg.d[d].length; });
  if (!dias.length) { app.innerHTML = '<h2>Treino vazio</h2><p class="aviso">Peça um novo link ao professor.</p>'; return; }
  if (!st.dia || dias.indexOf(st.dia) < 0) st.dia = dias[0];

  document.getElementById('titulo').childNodes[0].nodeValue = 'Olá, ' + (cfg.n || 'aluno') + ' ';
  document.title = 'Supreme · Treino de ' + (cfg.n || 'aluno');

  var resumoAtual = '';

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function br(iso) { var p = iso.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function num(v) { return String(v == null ? '' : v).replace(',', '.').trim(); }
  function fmt(v) { return num(v).replace('.', ','); }

  function rasc(dia) { if (!st.rascunho[dia]) st.rascunho[dia] = { data: hoje(), ex: {}, peso: '', obs: '' }; return st.rascunho[dia]; }

  function ultima(nome) {
    for (var i = st.hist.length - 1; i >= 0; i--) {
      var it = st.hist[i].itens || [];
      for (var j = 0; j < it.length; j++) {
        if (it[j].e === nome && it[j].s && it[j].s.length) {
          return it[j].s.map(function (s) { return fmt(s.k) + ' kg × ' + s.r; }).join('  ·  ') + '  (' + br(st.hist[i].data) + ')';
        }
      }
    }
    return '';
  }

  function render() {
    var r = rasc(st.dia);
    var h = '<div class="abas" id="abas">';
    dias.forEach(function (d) { h += '<button data-dia="' + esc(d) + '" class="' + (d === st.dia ? 'on' : '') + '">' + esc(d) + '</button>'; });
    h += '</div>';
    h += '<div style="margin-top:12px"><label class="c" for="data">Data do treino</label><input id="data" type="date" value="' + esc(r.data) + '"></div>';
    cfg.d[st.dia].forEach(function (ex, i) {
      var nome = ex.e, n = ex.s || 3, u = ultima(nome);
      h += '<section class="cartao"><h3><span>' + (i + 1) + '</span> ' + esc(nome) + '</h3>';
      h += '<div class="ultima">' + (u ? 'Última vez: ' + esc(u) : 'Primeira vez: anote o que você usou.') + '</div>';
      for (var s = 0; s < n; s++) {
        var v = (r.ex[i] && r.ex[i][s]) || { k: '', r: '' };
        h += '<div class="serie"><b>Série ' + (s + 1) + '</b>' +
          '<div><label class="c">Carga (kg)</label><input inputmode="decimal" data-i="' + i + '" data-s="' + s + '" data-f="k" value="' + esc(v.k) + '" placeholder="0"></div>' +
          '<div><label class="c">Repetições</label><input inputmode="numeric" data-i="' + i + '" data-s="' + s + '" data-f="r" value="' + esc(v.r) + '" placeholder="0"></div></div>';
      }
      h += '</section>';
    });
    h += '<div class="cartao"><div class="linha"><div><label class="c">Meu peso hoje (kg)</label><input id="peso" inputmode="decimal" value="' + esc(r.peso) + '" placeholder="opcional"></div><div></div></div>' +
      '<label class="c" style="margin-top:10px">Observação (dor, dificuldade, dúvida)</label><textarea id="obs">' + esc(r.obs) + '</textarea></div>';
    h += '<button class="btn" id="gerar">Gerar resumo do treino</button><div id="saida"></div>';
    h += '<h2>Treinos salvos</h2><div id="hist"></div>';
    app.innerHTML = h;
    renderHist();
    if (resumoAtual) mostrarResumo();
  }

  function montarResumo(dia, r) {
    var linhas = [], algum = false;
    cfg.d[dia].forEach(function (ex, i) {
      var sets = [];
      for (var s = 0; s < (ex.s || 3); s++) {
        var v = r.ex[i] && r.ex[i][s];
        if (v && (num(v.k) !== '' || num(v.r) !== '')) sets.push(fmt(v.k || 0) + ' kg x ' + (num(v.r) || 0));
      }
      if (sets.length) algum = true;
      linhas.push((i + 1) + '. ' + ex.e + ': ' + (sets.length ? sets.join(' | ') : 'não fiz'));
    });
    var t = '*Treino Supreme* 🏋️\nAluno: ' + (cfg.n || '') + '\nDia: ' + dia + ' · ' + br(r.data) + '\n';
    if (num(r.peso)) t += 'Peso: ' + fmt(r.peso) + ' kg\n';
    t += '\n' + linhas.join('\n');
    if (r.obs && r.obs.trim()) t += '\n\nObs: ' + r.obs.trim();
    return { texto: t, algum: algum };
  }

  function coletarItens(dia, r) {
    return cfg.d[dia].map(function (ex, i) {
      var s = [];
      for (var k = 0; k < (ex.s || 3); k++) {
        var v = r.ex[i] && r.ex[i][k];
        if (v && (num(v.k) !== '' || num(v.r) !== '')) s.push({ k: num(v.k) || '0', r: num(v.r) || '0' });
      }
      return { e: ex.e, s: s };
    });
  }

  function linkZap(texto) {
    var tel = String(cfg.p || '').replace(/\D/g, '');
    return 'https://wa.me/' + tel + '?text=' + encodeURIComponent(texto);
  }

  function mostrarResumo() {
    var out = document.getElementById('saida');
    if (!out) return;
    out.innerHTML = '<div class="caixa" id="txt"></div>' +
      '<a class="btn zap" id="zap" target="_blank" rel="noopener">Enviar para o professor (WhatsApp)</a>' +
      '<button class="btn sec" id="copiar">Copiar resumo</button>' +
      '<button class="btn" id="salvar">Salvar treino e limpar</button>' +
      '<div class="aviso" id="msg"></div>';
    document.getElementById('txt').textContent = resumoAtual;
    document.getElementById('zap').href = linkZap(resumoAtual);
  }

  function renderHist() {
    var el = document.getElementById('hist');
    if (!el) return;
    if (!st.hist.length) { el.innerHTML = '<p class="aviso">Quando você salvar um treino, ele aparece aqui.</p>'; return; }
    var h = '';
    for (var i = st.hist.length - 1; i >= 0; i--) {
      var x = st.hist[i];
      h += '<details class="hist"><summary>' + esc(x.dia) + ' · ' + br(x.data) + '</summary><div class="caixa">' + esc(x.texto) + '</div>' +
        '<a class="btn zap" target="_blank" rel="noopener" href="' + esc(linkZap(x.texto)) + '">Enviar de novo</a>' +
        '<button class="btn sec" data-apagar="' + i + '">Apagar</button></details>';
    }
    el.innerHTML = h;
  }

  app.addEventListener('click', function (e) {
    var t = e.target;
    if (t.dataset && t.dataset.dia) { st.dia = t.dataset.dia; resumoAtual = ''; save(); render(); return; }
    if (t.id === 'gerar') {
      var r = rasc(st.dia), m = montarResumo(st.dia, r);
      resumoAtual = m.texto; mostrarResumo();
      if (!m.algum) document.getElementById('msg').textContent = 'Você ainda não anotou nenhuma carga. Preencha e gere de novo.';
      document.getElementById('saida').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (t.id === 'copiar') {
      var msg = document.getElementById('msg');
      try {
        navigator.clipboard.writeText(resumoAtual).then(function () { msg.innerHTML = '<span class="ok">Resumo copiado.</span>'; }, function () { msg.textContent = 'Não consegui copiar. Segure o texto e copie.'; });
      } catch (err) { msg.textContent = 'Não consegui copiar. Segure o texto e copie.'; }
      return;
    }
    if (t.id === 'salvar') {
      var r2 = rasc(st.dia), m2 = montarResumo(st.dia, r2);
      if (!m2.algum) { document.getElementById('msg').textContent = 'Anote pelo menos uma carga antes de salvar.'; return; }
      st.hist.push({ dia: st.dia, data: r2.data, texto: m2.texto, itens: coletarItens(st.dia, r2) });
      delete st.rascunho[st.dia]; resumoAtual = ''; save(); render();
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      return;
    }
    if (t.dataset && t.dataset.apagar != null) {
      if (confirm('Apagar este treino salvo?')) { st.hist.splice(+t.dataset.apagar, 1); save(); renderHist(); }
    }
  });

  app.addEventListener('input', function (e) {
    var t = e.target, r = rasc(st.dia);
    if (t.dataset && t.dataset.f) {
      var i = t.dataset.i, s = t.dataset.s;
      if (!r.ex[i]) r.ex[i] = {}; if (!r.ex[i][s]) r.ex[i][s] = { k: '', r: '' };
      r.ex[i][s][t.dataset.f] = t.value;
    } else if (t.id === 'peso') r.peso = t.value;
    else if (t.id === 'obs') r.obs = t.value;
    else if (t.id === 'data') r.data = t.value || hoje();
    save();
  });

  render();
})();
