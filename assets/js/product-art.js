/* WONPICK product images. Official KOVO STORE / 우리카드 배구단 온라인 몰 product cuts,
   resized to 900px WebP under assets/images/goods. */
(function () {
  'use strict';

  function esc(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function src(product, opts) {
    if (!product) return '';
    opts = opts || {};
    if (product.playerImages && opts.player && product.playerImages[opts.player]) {
      return product.playerImages[opts.player];
    }
    return product.image || '';
  }

  function altFor(product, opts) {
    if (!product) return '상품 이미지';
    opts = opts || {};
    if (product.playerImages && opts.player && product.playerImages[opts.player]) {
      return product.name + ' ' + opts.player + ' 선택';
    }
    return product.name;
  }

  function render(product, opts) {
    if (!product) return '';
    opts = opts || {};
    var url = src(product, opts);
    if (!url) return '';
    var loading = opts.eager ? 'eager' : 'lazy';
    return '<img class="art-img" src="' + esc(url) + '" alt="' + esc(altFor(product, opts)) +
      '" width="900" height="900" loading="' + loading + '" decoding="async" draggable="false">';
  }

  window.WONArt = { render: render, src: src, alt: altFor };
})();
