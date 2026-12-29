import { TOOLS, BAGS, DOGS } from './config.js';

export function createUI(callbacks) {
  const elEaten = document.querySelector('#eaten');
  const elBag = document.querySelector('#bag');
  const elCoins = document.querySelector('#coins');
  const elDogs = document.querySelector('#dogsCount');
  const elWorldPct = document.querySelector('#worldPct');
  const elFindBtn = document.querySelector('#findBtn');
  const elFinaleBtn = document.querySelector('#finaleBtn');
  const elBuildBtn = document.querySelector('#buildBtn');
  const elFinaleModal = document.querySelector('#finaleModal');
  const elFinaleStats = document.querySelector('#finaleStats');
  const elGiftBtn = document.querySelector('#giftBtn');
  const elGiftReveal = document.querySelector('#giftReveal');
  const elFinaleCloseBtn = document.querySelector('#finaleCloseBtn');
  const elRestartBtn = document.querySelector('#restartBtn');
  const elTool = document.querySelector('#tool');
  const elDesc = document.querySelector('#desc');
  const elBagInfo = document.querySelector('#bagInfo');
  const elBar = document.querySelector('#bar');
  const elAim = document.querySelector('#aimLabel');
  const elToast = document.querySelector('#toast');
  const elShopBtn = document.querySelector('#shopBtn');
  const elShopModal = document.querySelector('#shopModal');
  const elShopCoins = document.querySelector('#shopCoins');
  const elShopList = document.querySelector('#shopList');
  const elShopClose = document.querySelector('#shopClose');
  const elZoneHint = document.querySelector('#zoneHint');
  const elTabTools = document.querySelector('#tabTools');
  const elTabBags = document.querySelector('#tabBags');
  const elTabDogs = document.querySelector('#tabDogs');

  let toastTimer = null;
  let shopOpen = false;
  let activeTab = 'tools';
  let lastState = null;

  elShopBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onToggleShop();
  });

  if (elFindBtn) {
    elFindBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onFindUneaten?.();
    });
  }

  if (elFinaleBtn) {
    elFinaleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onTriggerFinale?.();
    });
  }

  if (elBuildBtn) {
    elBuildBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onToggleBuildMode?.();
    });
  }

  if (elGiftBtn) {
    elGiftBtn.addEventListener('click', () => {
      elGiftBtn.style.display = 'none';
      if (elGiftReveal) elGiftReveal.classList.add('open');
      callbacks.onOpenGift?.();
    });
  }

  if (elFinaleCloseBtn) {
    elFinaleCloseBtn.addEventListener('click', () => {
      if (elFinaleModal) elFinaleModal.classList.remove('open');
    });
  }

  if (elRestartBtn) {
    elRestartBtn.addEventListener('click', () => {
      window.location.reload();
    });
  }

  elShopClose.addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onCloseShop();
  });

  function setTab(tab) {
    activeTab = tab;
    elTabTools.classList.toggle('active', tab === 'tools');
    elTabBags.classList.toggle('active', tab === 'bags');
    elTabDogs.classList.toggle('active', tab === 'dogs');
    if (lastState) renderShop(lastState);
  }

  elTabTools.addEventListener('click', () => setTab('tools'));
  elTabBags.addEventListener('click', () => setTab('bags'));
  elTabDogs.addEventListener('click', () => setTab('dogs'));

  function setShopOpen(open) {
    shopOpen = open;
    elShopModal.classList.toggle('open', open);
    if (open && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }

  function renderShop(state) {
    const { coins, ownedSet, level, ownedBags, bagLevel, ownedDogs, dogLevel } = state;
    elShopCoins.textContent = coins;
    elShopList.innerHTML = '';

    const nextTool = TOOLS.find((t) => !ownedSet.has(t.id));
    const nextBag = BAGS.find((b) => !ownedBags.has(b.id));
    const nextDog = DOGS.find((d) => !ownedDogs.has(d.id));

    elTabTools.textContent =
      nextTool && coins >= nextTool.price ? '🍴 Инструм. •' : '🍴 Инструм.';
    elTabBags.textContent =
      nextBag && coins >= nextBag.price ? '🎒 Сумки •' : '🎒 Сумки';
    elTabDogs.textContent =
      nextDog && coins >= nextDog.price ? '🐶 Собака •' : '🐶 Собака';

    if (activeTab === 'tools') {
      for (const t of TOOLS) {
        const owned = ownedSet.has(t.id);
        const equipped = level === t.id;
        const canBuy = !owned && coins >= t.price;

        const row = document.createElement('div');
        row.className = 'shopItem' + (equipped ? ' equipped' : '');

        const info = document.createElement('div');
        info.className = 'shopInfo';
        const bitesPerSec = (1 / t.cooldown).toFixed(2);
        info.innerHTML = `
          <strong>${t.name}</strong>
          <small>${t.desc}</small>
          <div class="shopMeta">⏱ ${bitesPerSec} ук/с · 🍰 +${t.crumbsPerBite}/укус · 📏 радиус ${t.biteRadius}м</div>
        `;

        const btn = document.createElement('button');
        btn.className = 'shopAction';
        if (equipped) {
          btn.textContent = 'В руках';
          btn.disabled = true;
        } else if (owned) {
          btn.textContent = 'Взять';
          btn.classList.add('equip');
          btn.addEventListener('click', () => callbacks.onEquipTool(t.id));
        } else {
          btn.textContent = `Купить · ${t.price} 💰`;
          btn.disabled = !canBuy;
          if (canBuy) btn.classList.add('buy');
          btn.addEventListener('click', () => callbacks.onBuyTool(t.id));
        }

        row.appendChild(info);
        row.appendChild(btn);
        elShopList.appendChild(row);
      }
    } else if (activeTab === 'bags') {
      for (const b of BAGS) {
        const owned = ownedBags.has(b.id);
        const equipped = bagLevel === b.id;
        const canBuy = !owned && coins >= b.price;

        const row = document.createElement('div');
        row.className = 'shopItem' + (equipped ? ' equipped' : '');

        const info = document.createElement('div');
        info.className = 'shopInfo';
        info.innerHTML = `
          <strong>${b.name}</strong>
          <small>${b.desc}</small>
          <div class="shopMeta">🎒 Вместимость: ${b.capacity} крошек</div>
        `;

        const btn = document.createElement('button');
        btn.className = 'shopAction';
        if (equipped) {
          btn.textContent = 'Надета';
          btn.disabled = true;
        } else if (owned) {
          btn.textContent = 'Надеть';
          btn.classList.add('equip');
          btn.addEventListener('click', () => callbacks.onEquipBag(b.id));
        } else {
          btn.textContent = `Купить · ${b.price} 💰`;
          btn.disabled = !canBuy;
          if (canBuy) btn.classList.add('buy');
          btn.addEventListener('click', () => callbacks.onBuyBag(b.id));
        }

        row.appendChild(info);
        row.appendChild(btn);
        elShopList.appendChild(row);
      }
    } else {
      for (const d of DOGS) {
        const owned = ownedDogs.has(d.id);
        const active = dogLevel === d.id;
        const canBuy = !owned && coins >= d.price;

        const row = document.createElement('div');
        row.className = 'shopItem' + (active ? ' equipped' : '');

        const info = document.createElement('div');
        info.className = 'shopInfo';
        const bps = (1 / d.cooldown).toFixed(2);
        info.innerHTML = `
          <strong>${d.name}</strong>
          <small>${d.desc}</small>
          <div class="shopMeta">🤖 Уровень ${d.id + 1} · ${bps} ук/с · 💰 +${d.coinsPerBite}/укус</div>
        `;

        const btn = document.createElement('button');
        btn.className = 'shopAction';
        if (active) {
          btn.textContent = 'Активна';
          btn.disabled = true;
        } else if (owned) {
          btn.textContent = 'Выбрать';
          btn.classList.add('equip');
          btn.addEventListener('click', () => callbacks.onEquipDog(d.id));
        } else {
          btn.textContent = `${dogLevel < 0 ? 'Купить' : 'Улучшить'} · ${d.price} 💰`;
          btn.disabled = !canBuy;
          if (canBuy) btn.classList.add('buy');
          btn.addEventListener('click', () => callbacks.onBuyDog(d.id));
        }

        row.appendChild(info);
        row.appendChild(btn);
        elShopList.appendChild(row);
      }
    }
  }

  function updateStats(state) {
    lastState = state;
    const {
      eaten,
      bag,
      coins,
      level,
      bagLevel,
      dogLevel,
      ownedSet,
      ownedBags,
      ownedDogs,
      inShopZone,
      worldPercent,
      finderActive,
      allMaxed,
      finaleActive,
      buildUnlocked,
      buildMode,
    } = state;
    const tool = TOOLS[level];
    const activeBag = BAGS[bagLevel];
    const cap = activeBag.capacity;
    const pct = Math.min(100, (bag / cap) * 100);
    const isFull = bag >= cap;

    elEaten.textContent = eaten;
    elBag.textContent = `${bag}/${cap}`;
    elCoins.textContent = coins;
    if (elDogs) elDogs.textContent = dogLevel >= 0 ? `Ур.${dogLevel + 1}` : 'нет';
    if (elWorldPct) elWorldPct.textContent = `${(worldPercent ?? 0).toFixed(1)}%`;
    if (elFindBtn) {
      elFindBtn.classList.toggle('active', Boolean(finderActive));
      elFindBtn.textContent = finderActive ? '🔍 Поиск: ВКЛ (Q)' : '🔍 Найти еду (Q)';
    }
    if (elFinaleBtn) {
      elFinaleBtn.style.display = allMaxed && !finaleActive && !buildUnlocked ? 'block' : 'none';
    }
    if (elBuildBtn) {
      elBuildBtn.style.display = buildUnlocked ? 'block' : 'none';
      elBuildBtn.classList.toggle('active', Boolean(buildMode));
      elBuildBtn.textContent = buildMode ? '🔨 Режим: СТРОИТЬ (T)' : '😋 Режим: ЕСТЬ · Строить (T)';
    }
    elTool.textContent = tool.name;
    elDesc.textContent = `${(1 / tool.cooldown).toFixed(2)} ук/с · ${activeBag.name}`;

    elBar.style.width = `${pct}%`;
    elBar.classList.toggle('full', isFull);

    if (isFull) {
      elBagInfo.textContent = 'Сумка полна! Иди в жёлтый круг у лавки 🍰→💰';
      elBagInfo.style.color = '#ff9a76';
    } else {
      elBagInfo.textContent = `Сумка: ${bag} / ${cap} · продай у лавки`;
      elBagInfo.style.color = '#cde3ea';
    }

    const nextTool = TOOLS.find((t) => !ownedSet.has(t.id));
    const nextBag = BAGS.find((b) => !ownedBags.has(b.id));
    const nextDog = DOGS.find((d) => !ownedDogs.has(d.id));
    const canAffordTool = nextTool && coins >= nextTool.price;
    const canAffordBag = nextBag && coins >= nextBag.price;
    const canAffordDog = nextDog && coins >= nextDog.price;
    const canAffordAny = Boolean(canAffordTool || canAffordBag || canAffordDog);

    elShopBtn.classList.toggle('ready', canAffordAny);
    if (canAffordAny) {
      elShopBtn.textContent = '🛒 Доступны покупки! (B)';
    } else {
      elShopBtn.textContent = '🛒 Магазин (B)';
    }

    elZoneHint.classList.toggle('show', Boolean(inShopZone) && !shopOpen);

    if (shopOpen) {
      renderShop(state);
    }
  }

  function setAimLabel(text) {
    if (elAim.textContent !== text) {
      elAim.textContent = text;
    }
  }

  function showToast(text) {
    elToast.textContent = text;
    elToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elToast.classList.remove('show'), 2000);
  }

  function showFinaleEnding(eatenCount, totalCoins) {
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    if (elFinaleStats) {
      elFinaleStats.textContent = `Всего укусов: ${eatenCount} · Заработано: ${totalCoins} 💰`;
    }
    if (elFinaleModal) {
      elFinaleModal.classList.add('open');
    }
  }

  return {
    updateStats,
    renderShop,
    setShopOpen,
    isShopOpen: () => shopOpen,
    setAimLabel,
    showToast,
    showFinaleEnding,
  };
}
