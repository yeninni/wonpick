/* WONPICK player collection: spend pickup coins, then see the player in the goods zone */
(function () {
  'use strict';
  var grid = document.getElementById('cast'), dialog = document.getElementById('buyDialog'), target = null;
  var hits = document.getElementById('lockerHits'), favBox = document.getElementById('lockerFav'), pickBox = document.getElementById('lockerPick'), deco = document.getElementById('decoDialog'), pick = null;

  function sprite(no, cls) {
    return '<span class="cast-sprite ' + (cls || '') + '" role="img" aria-label="' + WON.playerByNo(no).name + ' 캐릭터" style="background-image:url(assets/images/cast/pose/p' + no + '.webp)"></span>';
  }
  function render() {
    var coins = WON.wallet.coins(), n = WON.players.count(), all = WON.PLAYERS.length, price = WON.players.price;
    document.querySelector('[data-owned]').textContent = n + '/' + all;
    document.querySelector('[data-owned-bar]').style.width = n / all * 100 + '%';
    document.querySelector('[data-goal]').textContent = n === all ? '모든 선수를 모았어요!' : coins >= price ? '지금 ' + Math.min(Math.floor(coins / price), all - n) + '명을 데려올 수 있어요' : (price - coins) + '코인을 더 모으면 한 명을 데려와요';
    grid.innerHTML = WON.PLAYERS.map(function (p) {
      var has = WON.players.has(p.no), on = has && WON.players.active().indexOf(p.no) >= 0;
      return '<li class="cast-card' + (has ? ' is-owned' : '') + '"><span class="cast-no">' + p.no + '</span>' + sprite(p.no) +
        '<strong>' + p.name + '</strong><span class="cast-pos">' + p.pos + (p.role ? ' / ' + p.role : '') + '</span>' +
        (has ? '<button type="button" class="btn ' + (on ? 'btn-soft' : 'btn-outline') + '" data-toggle="' + p.no + '" aria-pressed="' + on + '">' + (on ? '굿즈존에 있어요' : '굿즈존에 부르기') + '</button>'
          : '<button type="button" class="btn btn-primary" data-buy="' + p.no + '"' + (coins < price ? ' disabled' : '') + '><i class="coin" aria-hidden="true"></i>' + price + (coins < price ? ' <small>코인 부족</small>' : ' 데려오기') + '</button>') + '</li>';
    }).join('');
    renderLocker();
    document.getElementById('coinLog').innerHTML = WON.wallet.log().slice(0, 4).map(function (l) {
      return '<li><span>' + l.why + '</span><b class="' + (l.n > 0 ? 'is-plus' : '') + '">' + (l.n > 0 ? '+' : '') + l.n + '</b></li>';
    }).join('');
  }

  /* ---------- MY LOCKER ---------- */
  hits.innerHTML = LOCKER.ORDER.map(function (no) {
    var a = LOCKER.place(no), top = a.y - LOCKER.LH + (a.right ? 0 : -32);
    return '<button type="button" data-locker="' + no + '" style="left:' + a.x / LOCKER.W * 100 + '%;top:' + top / LOCKER.H * 100 + '%;width:' + LOCKER.LW / LOCKER.W * 100 + '%;height:' + (LOCKER.LH + 32) / LOCKER.H * 100 + '%"></button>';
  }).join('');
  function nextPlayer() { for (var i = 0; i < WON.PLAYERS.length; i++) if (LOCKER.owned().indexOf(WON.PLAYERS[i].no) < 0) return WON.PLAYERS[i].no; return null; }
  function renderLocker() {
    var own = LOCKER.owned(), fav = LOCKER.favorite(), demo = LOCKER.isDemo(), coins = WON.wallet.coins(), price = WON.players.price;
    if (demo) { document.querySelector('[data-owned]').textContent = own.length + '/' + WON.PLAYERS.length; document.querySelector('[data-owned-bar]').style.width = own.length * 10 + '%'; }
    document.getElementById('demoTag').hidden = !demo;
    var no = pick || nextPlayer() || fav, p = WON.playerByNo(no), has = own.indexOf(no) >= 0;
    hits.querySelectorAll('button').forEach(function (b) {
      var n = Number(b.getAttribute('data-locker')), o = own.indexOf(n) >= 0;
      b.setAttribute('aria-label', n + '번 ' + WON.playerByNo(n).name + (o ? ', 데려온 선수' : ', 잠긴 라커') + (n === fav ? ', 최애' : ''));
      b.setAttribute('aria-pressed', String(n === pick));
    });
    favBox.innerHTML = demo ? '<p>선수 네 명을 모은 라커룸 예시예요.</p><button type="button" class="btn btn-outline" data-demo>내 라커룸 보기</button>'
      : fav ? '<strong><i aria-hidden="true">★</i> ' + fav + ' ' + WON.playerByNo(fav).name + '</strong><button type="button" class="btn btn-outline" data-deco>라커 꾸미기</button>'
        : '<p>첫 선수를 데려오면 라커 문이 열려요.</p><button type="button" class="btn btn-outline" data-demo>예시 보기</button>';
    var act;
    if (demo) act = '';
    else if (!has) act = '<button type="button" class="btn btn-primary" data-buy="' + no + '"' + (coins < price ? ' disabled' : '') + '>' + (coins < price ? (price - coins) + '코인 더 필요해요' : price + '코인으로 영입') + '</button>';
    else act = no === fav ? '<p class="locker-now">지금 최애 선수예요</p>' : '<button type="button" class="btn btn-primary" data-fav="' + no + '">최애로 정하기</button>';
    pickBox.innerHTML = '<h2>' + (has ? '우리 라커룸 선수' : '다음에 데려올 선수') + '</h2><div>' + sprite(no) + '<p><strong>' + no + ' ' + p.name + '</strong><span>' + p.pos + (p.role ? ' / ' + p.role : '') + '</span>' + '</p></div>' + act;
  }
  /* 선수 그림 위를 누르면 그 선수, 빈 곳이면 라커. 키보드로는 라커 버튼이 주인을 부른다. */
  var room = document.querySelector('.locker-room');
  function under(e) {
    var r = room.getBoundingClientRect();
    return LOCKER.hit((e.clientX - r.left) / r.width * LOCKER.W, (e.clientY - r.top) / r.height * LOCKER.H);
  }
  room.addEventListener('click', function (e) {
    var b = e.target.closest('[data-locker]'), no = (e.detail ? under(e) : null) || (b && Number(b.getAttribute('data-locker')));
    if (!no) return;
    pick = no;
    if (LOCKER.owned().indexOf(no) >= 0) LOCKER.touch(no);
    renderLocker();
  });
  room.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') room.style.cursor = under(e) ? 'pointer' : ''; });
  function renderDeco() {
    document.getElementById('decoTitle').textContent = WON.playerByNo(LOCKER.favorite()).name + ' 라커 꾸미기';
    document.getElementById('decoItems').innerHTML = LOCKER.ITEMS.map(function (t) { return '<button type="button" data-item="' + t.id + '" aria-pressed="' + (LOCKER.items().indexOf(t.id) >= 0) + '">' + t.name + '</button>'; }).join('');
    LOCKER.closeUp(document.getElementById('decoView'));
  }
  document.querySelector('.locker-side').addEventListener('click', function (e) {
    var fav = e.target.closest('[data-fav]');
    if (e.target.closest('[data-demo]')) { pick = null; LOCKER.setDemo(!LOCKER.isDemo()); render(); }
    if (e.target.closest('[data-deco]')) { renderDeco(); deco.showModal(); }
    if (fav) { LOCKER.setFavorite(Number(fav.getAttribute('data-fav'))); renderLocker(); WON.toast(WON.playerByNo(LOCKER.favorite()).name + ' 선수를 최애로 정했어요'); }
  });
  deco.addEventListener('click', function (e) {
    var t = e.target.closest('[data-item]');
    if (t) { LOCKER.toggleItem(t.getAttribute('data-item')); renderDeco(); deco.querySelector('[data-item="' + t.getAttribute('data-item') + '"]').focus(); }
    if (e.target.id === 'decoDone' || e.target === deco) deco.close();
  });

  document.querySelector('main').addEventListener('click', function (e) {
    var buy = e.target.closest('[data-buy]'), tog = e.target.closest('[data-toggle]');
    if (buy && !buy.disabled) {
      target = Number(buy.getAttribute('data-buy'));
      document.getElementById('buySprite').innerHTML = sprite(target);
      document.getElementById('buyTitle').textContent = WON.playerByNo(target).name + ' 선수를 데려올까요?';
      document.getElementById('buyText').textContent = WON.players.price + '코인을 쓰고 ' + (WON.wallet.coins() - WON.players.price) + '코인이 남아요.';
      dialog.showModal();
    }
    if (tog) {
      var no = Number(tog.getAttribute('data-toggle')), on = WON.players.toggle(no);
      WON.toast(WON.playerByNo(no).name + (on ? ' 선수가 굿즈존에 나왔어요' : ' 선수가 쉬러 갔어요'));
      grid.querySelector('[data-toggle="' + no + '"]').focus();
    }
  });
  document.getElementById('buyNo').addEventListener('click', function () { dialog.close(); });
  document.getElementById('buyYes').addEventListener('click', function () {
    var ok = WON.players.buy(target);
    dialog.close();
    if (!ok) return;
    pick = null;
    LOCKER.welcome(target);
    renderLocker();
    document.querySelector('.locker-room').scrollIntoView({ block: 'center', behavior: 'smooth' });
    WON.toast(WON.playerByNo(target).name + ' 선수의 라커가 열렸어요');
    var b = grid.querySelector('[data-toggle="' + target + '"]');
    if (b) { b.closest('li').classList.add('is-new'); b.focus({ preventScroll: true }); }
  });
  window.addEventListener('won:wallet', function () { LOCKER.refresh(); render(); });
  render();
})();
