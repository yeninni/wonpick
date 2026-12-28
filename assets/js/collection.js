/* WONPICK player collection: spend pickup coins, then see the player in the goods zone */
(function () {
  'use strict';
  var grid = document.getElementById('cast'), dialog = document.getElementById('buyDialog'), target = null;

  function sprite(no, cls) {
    return '<span class="cast-sprite ' + (cls || '') + '" role="img" aria-label="' + WON.playerByNo(no).name + ' 캐릭터" style="background-image:url(assets/images/cast/pose/p' + no + '.webp)"></span>';
  }
  function render() {
    var coins = WON.wallet.coins(), n = WON.players.count(), all = WON.PLAYERS.length, price = WON.players.price;
    document.querySelector('[data-owned]').textContent = n + ' / ' + all;
    document.querySelector('[data-owned-bar]').style.width = n / all * 100 + '%';
    document.querySelector('[data-goal]').textContent = n === all ? '모든 선수를 모았어요!' : coins >= price ? '지금 ' + Math.min(Math.floor(coins / price), all - n) + '명을 데려올 수 있어요' : (price - coins) + '코인을 더 모으면 한 명을 데려와요';
    grid.innerHTML = WON.PLAYERS.map(function (p) {
      var has = WON.players.has(p.no), on = has && WON.players.active().indexOf(p.no) >= 0;
      return '<li class="cast-card' + (has ? ' is-owned' : '') + '"><span class="cast-no">' + p.no + '</span>' + sprite(p.no) +
        '<strong>' + p.name + '</strong><span class="cast-pos">' + p.pos + (p.role ? ' / ' + p.role : '') + '</span>' +
        (has ? '<button type="button" class="btn ' + (on ? 'btn-soft' : 'btn-outline') + '" data-toggle="' + p.no + '" aria-pressed="' + on + '">' + (on ? '굿즈존에 있어요' : '굿즈존에 부르기') + '</button>'
          : '<button type="button" class="btn btn-primary" data-buy="' + p.no + '"' + (coins < price ? ' disabled' : '') + '><i class="coin" aria-hidden="true"></i>' + price + (coins < price ? ' <small>코인 부족</small>' : ' 데려오기') + '</button>') + '</li>';
    }).join('');
    document.getElementById('coinLog').innerHTML = WON.wallet.log().slice(0, 8).map(function (l) {
      return '<li><span>' + l.why + '</span><b class="' + (l.n > 0 ? 'is-plus' : '') + '">' + (l.n > 0 ? '+' : '') + l.n + '</b></li>';
    }).join('');
  }

  grid.addEventListener('click', function (e) {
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
    WON.toast(WON.playerByNo(target).name + ' 선수가 굿즈존에 나왔어요');
    var b = grid.querySelector('[data-toggle="' + target + '"]');
    if (b) { b.closest('li').classList.add('is-new'); b.focus(); }
  });
  window.addEventListener('won:wallet', render);
  render();
})();
