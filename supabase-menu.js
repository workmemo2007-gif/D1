/* ربط موقع الزبائن (دايت فود) بقاعدة بيانات سوبر بيس
   يستبدل تحميل menu.json: أي تعديل من لوحة الإدارة يظهر هنا تلقائياً.
   يوضع هذا الملف بجانب index.html ويُحمَّل بعد السكربت الرئيسي مباشرة. */
(() => {
  const API = 'https://fbgcpxkiwblidjjetiln.supabase.co/rest/v1';
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZiZ2NweGtpd2JsaWRqamV0aWxuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NjYzODcsImV4cCI6MjExMTU0MjM4N30.qxxYy00Tg5KPB17j9fHcSRcy_k7hVxFx96ScQs6e0zA';
  const REFRESH_MS = 60000;

  // أيقونة كل قسم حسب اسمه
  const ICONS = [['دجاج','fa-drumstick-bite'],['لحم','fa-bacon'],['سمك','fa-fish'],['كومبير','fa-bowl-food'],
    ['معكرون','fa-bowl-food'],['سندويج','fa-burger'],['صاج','fa-pizza-slice'],['سلط','fa-leaf'],
    ['حساء','fa-mug-hot'],['فطور','fa-egg'],['عصير','fa-martini-glass-citrus']];
  // معرّفات الأقسام التي تستخدمها روابط الفوتر
  const SLUGS = [['دجاج','cat-chicken'],['لحم','cat-meat'],['سمك','cat-fish'],['سلط','cat-salads']];
  const pick = (list, name, def) => list.find(([k]) => name.includes(k))?.[1] ?? def;

  const get = (path) => fetch(`${API}/${path}`, {
    headers: { apikey: KEY, Authorization: 'Bearer ' + KEY }, cache: 'no-store'
  }).then(r => { if (!r.ok) throw new Error(path + ' ' + r.status); return r.json(); });

  // السماح بصور GitHub وصور سوبر بيس
  window.safeImageUrl = (value) => {
    try {
      const u = new URL(value);
      if (u.protocol === 'https:' && !u.username && !u.password &&
          (u.hostname === 'raw.githubusercontent.com' || u.hostname === 'fbgcpxkiwblidjjetiln.supabase.co')) return u.href;
    } catch (_) {}
    return customLogoUrl;
  };

  async function buildMenu() {
    const [cats, items] = await Promise.all([
      get('categories?select=id,name&order=sort_order'),
      // الزبون يرى فقط الأطباق المتوفرة التي لها كمية
      get('menu_items?select=id,category_id,name,price,image_url,description&is_available=eq.true&stock=gt.0&order=sort_order&limit=1000')
    ]);
    return cats.map(c => {
      const dishes = items.filter(i => i.category_id === c.id).map(i => ({
        id: 'd' + i.id,
        name: { ar: i.name, en: i.name },
        desc: { ar: i.description || '', en: i.description || '' },
        price: i.price, cal: 0, img: i.image_url || customLogoUrl
      }));
      if (!dishes.length) return null;
      return {
        id: pick(SLUGS, c.name, 'cat-' + c.id),
        title: { ar: c.name, en: c.name },
        icon: pick(ICONS, c.name, 'fa-utensils'),
        headerImg: (dishes.find(d => d.img !== customLogoUrl) || dishes[0]).img,
        subCategories: [{ title: { ar: 'الأطباق', en: 'Dishes' }, dishes }]
      };
    }).filter(Boolean);
  }

  let lastSnapshot = '';
  async function refresh(silent) {
    try {
      if (!silent) { isLoadingMenu = true; renderIsolatedActiveCategory(); }
      const menu = await buildMenu();
      if (!menu.length) throw new Error('empty menu');
      const snap = JSON.stringify(menu);
      if (snap !== lastSnapshot) {            // لا نعيد الرسم إلا إذا تغيّرت البيانات
        lastSnapshot = snap;
        menuData = menu;
        if (!menu.some(c => c.id === activeCategoryId)) activeCategoryId = menu[0].id;
        menuLoadError = '';
        const h = document.querySelector('#heroMainBody h3');
        if (h) h.innerHTML = `<i class="fa-solid fa-layer-group text-brand-400"></i> القوائم الرئيسية (${menu.length} قسماً)`;
        isLoadingMenu = false;
        renderApp();
      }
    } catch (e) {
      console.warn('تعذّر تحميل المنيو من سوبر بيس', e);
      if (!silent) menuLoadError = 'تعذّر تحميل القائمة. تحقق من الاتصال ثم أعد المحاولة.';
    } finally {
      if (!silent) { isLoadingMenu = false; renderApp(); }
    }
  }

  window.loadPublishedMenu = () => refresh(false);
  setInterval(() => refresh(true), REFRESH_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(true); });

  // لا توجد سعرات في قاعدة البيانات حالياً: نخفي أسطر السعرات
  const st = document.createElement('style');
  st.textContent = '#floatingCartCalories{display:none!important}';
  document.head.appendChild(st);
  const calRow = document.getElementById('cartTotalCalories')?.parentElement;
  if (calRow) calRow.style.display = 'none';
  const cartBox = document.getElementById('cartItemsContainer');
  if (cartBox) new MutationObserver(() => cartBox.querySelectorAll('span').forEach(s => {
    if (s.textContent.includes('(0 cal)')) s.textContent = s.textContent.replace(/\s*\(0 cal\)/, '');
  })).observe(cartBox, { childList: true });
})();
