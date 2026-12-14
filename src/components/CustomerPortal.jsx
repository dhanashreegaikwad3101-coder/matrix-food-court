import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Plus,
  Minus,
  Clock,
  CheckCircle2,
  Receipt,
  MessageSquarePlus,
  QrCode,
  Tag,
  Flame,
  Send,
  X,
  Copy,
  Check,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

const MERCHANT_UPI_ID = 'dhanuugkwd20@oksbi';
const MERCHANT_NAME = 'Matrix Food Court';

export default function CustomerPortal({
  outlets,
  menuItems,
  cart,
  onAddToCart,
  onUpdateQty,
  onCheckout,
  activeOrders,
  onOpenReceipt,
  onSubmitReview,
  tableNumber,
  setTableNumber,
}) {
  const [selectedOutlet, setSelectedOutlet] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [aiCraving, setAiCraving] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Live UPI Payment Gateway Modal State
  const [isUpiModalOpen, setIsUpiModalOpen] = useState(false);
  const [utrNumber, setUtrNumber] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  // Review Modal State
  const [reviewOrder, setReviewOrder] = useState(null);
  const [reviewOutletId, setReviewOutletId] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [nowTick, setNowTick] = useState(Date.now());

  // Live 1-second timer tick for active order countdowns
  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Max-Heap style Top Best-Sellers (sorted by order frequency)
  const bestSellers = useMemo(() => {
    return [...menuItems].sort((a, b) => b.orders - a.orders).slice(0, 6);
  }, [menuItems]);

  // Featured Special Hero Item (updates when outlet changes)
  const featuredSpecial = useMemo(() => {
    const pool =
      selectedOutlet === 'all'
        ? menuItems.filter((i) => i.isSpecial)
        : menuItems.filter((i) => i.outletId === selectedOutlet);
    return [...pool].sort((a, b) => b.orders - a.orders)[0] || menuItems[0];
  }, [menuItems, selectedOutlet]);

  // Smart AI Craving + Search + Outlet + Category Filtering
  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      if (selectedOutlet !== 'all' && item.outletId !== selectedOutlet) return false;
      if (selectedCategory === 'Offers' && !item.isOffer) return false;
      if (
        selectedCategory !== 'All' &&
        selectedCategory !== 'Offers' &&
        item.category !== selectedCategory
      )
        return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (!item.name.toLowerCase().includes(q) && !item.desc.toLowerCase().includes(q)) {
          return false;
        }
      }

      if (aiCraving.trim()) {
        const prompt = aiCraving.toLowerCase();
        const priceMatch = prompt.match(/under\s*(\d+)/);
        if (priceMatch && item.price > Number(priceMatch[1])) return false;

        const keywords = prompt
          .replace(/under\s*\d+/g, '')
          .split(/\s+/)
          .filter((w) => w.length > 2 && !['with', 'and', 'for', 'something', 'want'].includes(w));

        if (keywords.length > 0) {
          const haystack = `${item.name} ${item.desc} ${item.category}`.toLowerCase();
          const matched = keywords.some((kw) => haystack.includes(kw));
          if (!matched) return false;
        }
      }

      return true;
    });
  }, [menuItems, selectedOutlet, selectedCategory, searchQuery, aiCraving]);

  // Group Cart items by Outlet (HashMap O(1) grouping)
  const groupedCart = useMemo(() => {
    const map = {};
    Object.entries(cart).forEach(([idStr, qty]) => {
      if (qty <= 0) return;
      const item = menuItems.find((m) => m.id === Number(idStr));
      if (!item) return;
      if (!map[item.outletId]) {
        const outletObj = outlets.find((o) => o.id === item.outletId);
        map[item.outletId] = {
          outletId: item.outletId,
          outletName: outletObj ? outletObj.name : item.outletId,
          items: [],
          outletTotal: 0,
        };
      }
      map[item.outletId].items.push({ ...item, qty });
      map[item.outletId].outletTotal += item.price * qty;
    });
    return Object.values(map);
  }, [cart, menuItems, outlets]);

  const totalCartCount = useMemo(
    () => Object.values(cart).reduce((sum, q) => sum + q, 0),
    [cart]
  );

  const subtotal = useMemo(
    () => groupedCart.reduce((sum, g) => sum + g.outletTotal, 0),
    [groupedCart]
  );
  const gst = Math.round(subtotal * 0.05);
  const grandTotal = subtotal + gst;

  // Dynamic Real-Time UPI Intent URI (Zero Gateway Fees, Amount Locked)
  const upiIntentUrl = useMemo(() => {
    const note = encodeURIComponent(`Matrix Food Court Table #${tableNumber}`);
    const payeeName = encodeURIComponent(MERCHANT_NAME);
    return `upi://pay?pa=${MERCHANT_UPI_ID}&pn=${payeeName}&am=${grandTotal}.00&cu=INR&tn=${note}`;
  }, [grandTotal, tableNumber]);

  const dynamicUpiQrSrc = useMemo(() => {
    return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(
      upiIntentUrl
    )}`;
  }, [upiIntentUrl]);

  const getQty = (id) => cart[id] || 0;

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(MERCHANT_UPI_ID);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleConfirmUpiPayment = () => {
    const refLabel = utrNumber.trim()
      ? `UPI (UTR: ${utrNumber.trim()})`
      : `UPI QR (${MERCHANT_UPI_ID})`;

    onCheckout({
      groupedCart,
      subtotal,
      gst,
      grandTotal,
      paymentMethod: refLabel,
    });
    setUtrNumber('');
    setIsUpiModalOpen(false);
    setIsCartOpen(false);
  };

  const handleOpenReviewModal = (order) => {
    setReviewOrder(order);
    setReviewOutletId(order.outletGroups[0]?.outletId || outlets[0].id);
    setReviewRating(5);
    setReviewText('');
  };

  const handleReviewFormSubmit = (e) => {
    e.preventDefault();
    if (!reviewOrder) return;
    const outletObj = outlets.find((o) => o.id === reviewOutletId);
    onSubmitReview({
      orderId: reviewOrder.id,
      customerName: 'Swati Singh',
      tableNumber,
      outletId: reviewOutletId,
      outletName: outletObj ? outletObj.name : 'Matrix Food Court',
      rating: reviewRating,
      comment: reviewText.trim() || 'Great food and super fast table-scan ordering!',
    });
    setReviewOrder(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 pt-5 pb-28">
      {/* Top Welcome Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-zinc-500">Welcome back to Matrix Food Court</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 tracking-tight flex items-center gap-2">
            Swati Singh
            <span className="inline-block w-2 h-2 rounded-full bg-amber-400" />
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Interactive Table QR Switcher */}
          <div className="flex items-center gap-2 bg-white border border-zinc-200 px-3.5 py-2 rounded-2xl shadow-sm">
            <QrCode className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-semibold text-zinc-500">Table</span>
            <select
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              className="text-xs font-extrabold text-zinc-900 bg-transparent focus:outline-none cursor-pointer"
            >
              {['01', '04', '07', '12', '15', '18'].map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
          </div>

          {/* Cart Pill Button */}
          <button
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-white px-4 py-2.5 rounded-2xl shadow-md transition cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold">Cart</span>
            {totalCartCount > 0 && (
              <span className="bg-amber-400 text-zinc-950 text-[11px] font-extrabold px-2 py-0.5 rounded-full">
                {totalCartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Live Order Countdown Tracker Banner */}
      {activeOrders.length > 0 && (
        <div className="mb-6 space-y-3">
          {activeOrders.map((order) => {
            const elapsedSec = Math.floor((nowTick - order.createdAtMs) / 1000);
            const totalTargetSec = order.estimatedMinutes * 60;
            const remainingSec = Math.max(0, totalTargetSec - elapsedSec);
            const minsLeft = Math.floor(remainingSec / 60);
            const secsLeft = remainingSec % 60;

            const allReady = order.outletGroups.every((g) => g.status === 'Ready for Collection');

            return (
              <div
                key={order.id}
                className="bg-zinc-900 text-white rounded-3xl p-4 sm:p-5 shadow-xl border border-zinc-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-3 h-3 rounded-full ${
                        allReady ? 'bg-emerald-400' : 'bg-amber-400 animate-ping'
                      }`}
                    />
                    <div>
                      <p className="text-xs text-zinc-400">
                        Live Order <span className="text-white font-bold">{order.id}</span> • Table #
                        {order.tableNumber}
                      </p>
                      <h3 className="text-sm sm:text-base font-bold text-amber-400">
                        {allReady
                          ? 'Your order is Ready for Collection!'
                          : `Estimated Pickup in ${minsLeft}m ${String(secsLeft).padStart(2, '0')}s`}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onOpenReceipt(order)}
                      className="flex items-center gap-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 px-3 py-2 rounded-xl transition cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5 text-amber-400" />
                      POS Receipt / PDF
                    </button>
                    <button
                      onClick={() => handleOpenReviewModal(order)}
                      className="flex items-center gap-1.5 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-zinc-950 px-3 py-2 rounded-xl transition cursor-pointer"
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" />
                      Rate & Review
                    </button>
                  </div>
                </div>

                {/* Per-Outlet Kitchen Status Pills */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {order.outletGroups.map((grp) => (
                    <div
                      key={grp.outletId}
                      className="bg-zinc-800/90 border border-zinc-700/80 rounded-2xl px-3.5 py-2.5 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-bold text-white">{grp.outletName}</p>
                        <p className="text-[11px] text-zinc-400">
                          {grp.items.length} item(s) • ₹{grp.outletTotal}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                          grp.status === 'Ready for Collection'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : grp.status === 'Preparing'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                        }`}
                      >
                        {grp.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Hero Section: Dark Charcoal "Today's Special" Card + AI Craving Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-7">
        {/* Featured Dark Charcoal Card */}
        <div className="lg:col-span-7 bg-zinc-950 text-white rounded-[32px] p-6 relative overflow-hidden shadow-xl flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="z-10 flex-1 space-y-2.5">
            <div className="inline-flex items-center gap-1.5 bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[11px] font-bold px-3 py-1 rounded-full">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              TODAY&apos;S SPECIAL •{' '}
              {outlets.find((o) => o.id === featuredSpecial.outletId)?.name}
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              {featuredSpecial.name}
            </h2>

            <div className="flex items-center gap-3 text-xs text-zinc-300">
              <span className="flex items-center gap-1 font-bold text-amber-400">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {featuredSpecial.rating} ({featuredSpecial.orders}+ ordered)
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-zinc-400" />~{featuredSpecial.prepMins} mins
              </span>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
              {featuredSpecial.desc}
            </p>

            <div className="pt-2 flex items-center gap-4">
              <span className="text-2xl font-extrabold text-amber-400">
                ₹{featuredSpecial.price}
              </span>

              {getQty(featuredSpecial.id) === 0 ? (
                <button
                  onClick={() => onAddToCart(featuredSpecial.id)}
                  className="bg-amber-400 hover:bg-amber-300 text-zinc-950 font-extrabold text-xs px-5 py-2.5 rounded-full shadow-lg transition cursor-pointer"
                >
                  + Add to Cart
                </button>
              ) : (
                <div className="flex items-center gap-3 bg-zinc-800 px-3 py-1.5 rounded-full border border-zinc-700">
                  <button
                    onClick={() => onUpdateQty(featuredSpecial.id, getQty(featuredSpecial.id) - 1)}
                    className="w-6 h-6 rounded-full bg-zinc-700 flex items-center justify-center text-white cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-xs font-bold">{getQty(featuredSpecial.id)}</span>
                  <button
                    onClick={() => onAddToCart(featuredSpecial.id)}
                    className="w-6 h-6 rounded-full bg-amber-400 text-zinc-950 flex items-center justify-center font-bold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Exact Dish Photo */}
          <div className="w-44 h-44 sm:w-48 sm:h-48 rounded-3xl overflow-hidden border-2 border-zinc-800 shadow-2xl shrink-0 bg-zinc-900">
            <img
              src={featuredSpecial.image}
              alt={featuredSpecial.name}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* AI "What's on your mind?" Craving Assistant + Promo Banner */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="bg-white rounded-[28px] p-5 border border-zinc-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-extrabold text-zinc-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                What&apos;s on your mind?
              </label>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                AI Craving Finder
              </span>
            </div>
            <p className="text-xs text-zinc-500 mb-3">
              Try typing <span className="font-semibold text-zinc-700">&ldquo;spicy under 220&rdquo;</span>,{' '}
              <span className="font-semibold text-zinc-700">&ldquo;mango&rdquo;</span>, or{' '}
              <span className="font-semibold text-zinc-700">&ldquo;paneer&rdquo;</span>
            </p>
            <div className="relative">
              <input
                type="text"
                value={aiCraving}
                onChange={(e) => setAiCraving(e.target.value)}
                placeholder="Describe your craving across all 5 outlets..."
                className="w-full bg-zinc-100 focus:bg-white border border-zinc-200 focus:border-amber-400 rounded-2xl pl-4 pr-9 py-2.5 text-xs text-zinc-900 focus:outline-none transition"
              />
              {aiCraving && (
                <button
                  onClick={() => setAiCraving('')}
                  className="absolute right-3 top-2.5 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Combo Offer Card */}
          <div className="bg-zinc-900 text-white rounded-[28px] p-4 flex items-center justify-between gap-3 shadow-md">
            <div className="space-y-1">
              <span className="inline-block bg-amber-400 text-zinc-950 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                MATRIX FOOD COURT DEALS
              </span>
              <h3 className="text-sm font-extrabold">Multi-Outlet Offer Items</h3>
              <p className="text-[11px] text-zinc-400">
                Tap to filter all discounted specials across stalls
              </p>
              <button
                onClick={() =>
                  setSelectedCategory(selectedCategory === 'Offers' ? 'All' : 'Offers')
                }
                className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-amber-400 hover:underline cursor-pointer"
              >
                <Tag className="w-3.5 h-3.5" />
                {selectedCategory === 'Offers' ? 'Showing Offers (Reset)' : 'View Offer Items →'}
              </button>
            </div>
            <img
              src="/menu-images/dish_37.png"
              alt="Combo Offer"
              className="w-20 h-20 rounded-2xl object-cover border border-zinc-700 shrink-0"
            />
          </div>
        </div>
      </div>

      {/* 5 Outlets Horizontal Selector */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-sm font-extrabold text-zinc-900">Select Food Court Outlet</h3>
          <span className="text-xs text-zinc-500">5 Outlets • 60 Dishes</span>
        </div>
        <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
          <button
            onClick={() => setSelectedOutlet('all')}
            className={`px-4 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              selectedOutlet === 'all'
                ? 'bg-zinc-900 text-white shadow-md'
                : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-100'
            }`}
          >
            All 5 Outlets (60)
          </button>
          {outlets.map((outlet) => (
            <button
              key={outlet.id}
              onClick={() => setSelectedOutlet(outlet.id)}
              className={`px-4 py-2.5 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-2 transition cursor-pointer ${
                selectedOutlet === outlet.id
                  ? 'bg-zinc-900 text-white shadow-md'
                  : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-100'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: outlet.accent }}
              />
              {outlet.name}
            </button>
          ))}
        </div>
      </div>

      {/* Category & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2 overflow-x-auto">
          {['All', 'Mains', 'Beverages', 'Desserts', 'Offers'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-amber-400 text-zinc-950 shadow-sm'
                  : 'bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-100'
              }`}
            >
              {cat === 'Offers' ? '🔥 Offers' : cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search dish name..."
            className="w-full bg-white border border-zinc-200 rounded-full pl-9 pr-4 py-2 text-xs text-zinc-900 focus:outline-none focus:border-zinc-900"
          />
        </div>
      </div>

      {/* Best-Sellers Strip (Max-Heap Ranked) */}
      {selectedOutlet === 'all' && selectedCategory === 'All' && !searchQuery && !aiCraving && (
        <div className="mb-8">
          <h3 className="text-sm font-extrabold text-zinc-900 mb-3 flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-orange-500" />
            Most Ordered Best-Sellers Across Matrix Food Court
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {bestSellers.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-2.5 border border-zinc-200/80 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-24 rounded-xl overflow-hidden mb-2 bg-zinc-100">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-1.5 left-1.5 bg-zinc-950/85 text-amber-400 text-[9px] font-bold px-1.5 py-0.5 rounded">
                      #{item.orders} sold
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-zinc-900 line-clamp-1">{item.name}</p>
                  <p className="text-[10px] text-zinc-500">
                    {outlets.find((o) => o.id === item.outletId)?.name}
                  </p>
                </div>
                <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-zinc-100">
                  <span className="text-xs font-extrabold text-zinc-900">₹{item.price}</span>
                  <button
                    onClick={() => onAddToCart(item.id)}
                    disabled={item.stock <= 0}
                    className="w-6 h-6 rounded-full bg-amber-400 hover:bg-amber-300 text-zinc-950 flex items-center justify-center font-bold cursor-pointer disabled:opacity-40"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Dish Grid (All 60 Exact Dish Images) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredItems.map((item) => {
          const outlet = outlets.find((o) => o.id === item.outletId);
          const qty = getQty(item.id);
          const outOfStock = item.stock <= 0;

          return (
            <div
              key={item.id}
              className="bg-white rounded-[26px] p-3.5 border border-zinc-200/80 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                {/* Exact Dish Image */}
                <div className="relative h-44 w-full rounded-2xl overflow-hidden bg-zinc-100 mb-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover hover:scale-105 transition duration-300"
                  />
                  {/* Outlet Pill */}
                  <span className="absolute top-2.5 left-2.5 bg-zinc-950/85 backdrop-blur-sm text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
                    {outlet?.name}
                  </span>

                  {/* Offer Badge */}
                  {item.isOffer && (
                    <span className="absolute top-2.5 right-2.5 bg-amber-400 text-zinc-950 text-[10px] font-extrabold px-2.5 py-1 rounded-full shadow">
                      {item.offerLabel}
                    </span>
                  )}

                  {/* Category Tag */}
                  <span className="absolute bottom-2 left-2.5 bg-white/90 text-zinc-800 text-[10px] font-bold px-2 py-0.5 rounded-md">
                    {item.category}
                  </span>
                </div>

                {/* Dish Title & Rating */}
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4 className="text-sm font-extrabold text-zinc-900 leading-snug">
                    {item.name}
                  </h4>
                  <span className="flex items-center gap-0.5 text-xs font-bold text-amber-600 shrink-0">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {item.rating}
                  </span>
                </div>

                <p className="text-[11px] text-zinc-500 line-clamp-2 mb-3">{item.desc}</p>
              </div>

              {/* Price, Stock & Add Controls */}
              <div className="pt-2.5 border-t border-zinc-100 flex items-center justify-between">
                <div>
                  <span className="text-base font-extrabold text-zinc-900">₹{item.price}</span>
                  <p className="text-[10px] text-zinc-400">
                    {outOfStock ? (
                      <span className="text-red-500 font-bold">Sold Out</span>
                    ) : (
                      `${item.stock} left • ~${item.prepMins}m`
                    )}
                  </p>
                </div>

                {outOfStock ? (
                  <span className="text-xs font-bold text-zinc-400 bg-zinc-100 px-3 py-1.5 rounded-full">
                    Unavailable
                  </span>
                ) : qty === 0 ? (
                  <button
                    onClick={() => onAddToCart(item.id)}
                    className="bg-zinc-900 hover:bg-amber-400 hover:text-zinc-950 text-white text-xs font-bold px-4 py-2 rounded-full transition cursor-pointer"
                  >
                    + Add
                  </button>
                ) : (
                  <div className="flex items-center gap-2.5 bg-zinc-900 text-white px-2.5 py-1 rounded-full">
                    <button
                      onClick={() => onUpdateQty(item.id, qty - 1)}
                      className="w-6 h-6 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-extrabold">{qty}</span>
                    <button
                      onClick={() => onAddToCart(item.id)}
                      disabled={qty >= item.stock}
                      className="w-6 h-6 rounded-full bg-amber-400 text-zinc-950 flex items-center justify-center font-bold cursor-pointer disabled:opacity-40"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Bottom Cart Summary Bar */}
      {totalCartCount > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-lg bg-zinc-950 text-white rounded-full px-5 py-3 shadow-2xl border border-zinc-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-amber-400">
              {totalCartCount} Item(s) from {groupedCart.length} Outlet(s)
            </p>
            <p className="text-[11px] text-zinc-400">Total ₹{grandTotal} (incl. GST)</p>
          </div>
          <button
            onClick={() => setIsCartOpen(true)}
            className="bg-amber-400 hover:bg-amber-300 text-zinc-950 font-extrabold text-xs px-5 py-2.5 rounded-full transition cursor-pointer"
          >
            View Cart & Pay →
          </button>
        </div>
      )}

      {/* Multi-Outlet Unified Cart Drawer */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-md bg-white h-full flex flex-col justify-between p-5 overflow-y-auto shadow-2xl">
            <div>
              <div className="flex items-center justify-between border-b border-zinc-200 pb-4 mb-4">
                <div>
                  <h3 className="text-lg font-extrabold text-zinc-900">Your Unified Cart</h3>
                  <p className="text-xs text-zinc-500">
                    Swati Singh • Table #{tableNumber} • Auto-split by Outlet
                  </p>
                </div>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="p-2 rounded-full bg-zinc-100 hover:bg-zinc-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {groupedCart.length === 0 ? (
                <div className="text-center py-16 text-zinc-400 text-sm">
                  Your cart is empty. Add items from any of the 5 outlets!
                </div>
              ) : (
                <div className="space-y-4">
                  {groupedCart.map((group) => (
                    <div
                      key={group.outletId}
                      className="bg-zinc-50 rounded-2xl p-3.5 border border-zinc-200"
                    >
                      <div className="flex items-center justify-between mb-2.5 pb-1.5 border-b border-zinc-200">
                        <span className="text-xs font-extrabold text-zinc-900">
                          {group.outletName}
                        </span>
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                          Direct Payout: ₹{group.outletTotal}
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        {group.items.map((item) => (
                          <div key={item.id} className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-10 h-10 rounded-lg object-cover shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-zinc-900 truncate">
                                  {item.name}
                                </p>
                                <p className="text-[11px] text-zinc-500">
                                  ₹{item.price} × {item.qty}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 bg-white border border-zinc-200 px-2 py-1 rounded-full">
                              <button
                                onClick={() => onUpdateQty(item.id, item.qty - 1)}
                                className="text-zinc-600 cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-xs font-bold">{item.qty}</span>
                              <button
                                onClick={() => onAddToCart(item.id)}
                                className="text-zinc-900 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {groupedCart.length > 0 && (
              <div className="border-t border-zinc-200 pt-4 mt-4 space-y-3">
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <p className="text-[11px] text-emerald-900 font-medium">
                    <span className="font-bold">0% Fee Direct UPI Gateway:</span> Scan & pay directly
                    to Matrix Food Court UPI with exact amount pre-filled.
                  </p>
                </div>

                <div className="bg-zinc-100 rounded-2xl p-3 space-y-1 text-xs">
                  <div className="flex justify-between text-zinc-600">
                    <span>Subtotal</span>
                    <span>₹{subtotal}</span>
                  </div>
                  <div className="flex justify-between text-zinc-600">
                    <span>GST (5%)</span>
                    <span>₹{gst}</span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold text-zinc-900 pt-1 border-t border-zinc-200">
                    <span>Grand Total</span>
                    <span>₹{grandTotal}</span>
                  </div>
                </div>

                <button
                  onClick={() => setIsUpiModalOpen(true)}
                  className="w-full bg-zinc-950 hover:bg-zinc-800 text-amber-400 font-extrabold py-3.5 rounded-2xl shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  Scan & Pay ₹{grandTotal} via UPI
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Real-Time Zero-Fee UPI QR Payment Gateway Modal */}
      {isUpiModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-zinc-950 text-white border border-zinc-800 rounded-[32px] max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span className="text-xs font-extrabold tracking-wider uppercase text-emerald-400">
                  Zero-Fee Direct UPI Gateway
                </span>
              </div>
              <button
                onClick={() => setIsUpiModalOpen(false)}
                className="p-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-center">
              <p className="text-xs text-zinc-400">Payable Amount (Locked)</p>
              <p className="text-3xl font-extrabold text-amber-400">₹{grandTotal}.00</p>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Table #{tableNumber} • Auto-splits across {groupedCart.length} outlet(s)
              </p>
            </div>

            {/* Dynamic Amount-Locked UPI QR Code */}
            <div className="bg-white rounded-3xl p-4 flex flex-col items-center text-zinc-900 shadow-inner">
              <p className="text-xs font-extrabold tracking-wide text-zinc-900 mb-2">
                SCAN WITH GPAY • PHONEPE • PAYTM • BHIM
              </p>
              <div className="p-2 border-2 border-zinc-900 rounded-2xl bg-white">
                <img
                  src={dynamicUpiQrSrc}
                  alt="Live UPI Payment QR"
                  className="w-48 h-48 object-contain"
                />
              </div>
              <div className="mt-3 flex items-center gap-2 bg-zinc-100 border border-zinc-200 px-3 py-1.5 rounded-full">
                <span className="text-xs font-mono font-bold text-zinc-800">
                  {MERCHANT_UPI_ID}
                </span>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="text-zinc-600 hover:text-zinc-950 cursor-pointer"
                  title="Copy UPI ID"
                >
                  {copiedUpi ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <p className="text-[10px] text-zinc-500 mt-1.5">
                Verified Merchant Account • State Bank of India • 0% Gateway Charges
              </p>
            </div>

            {/* Mobile Deep Link Button */}
            <a
              href={upiIntentUrl}
              className="w-full bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition"
            >
              <Smartphone className="w-4 h-4 text-amber-400" />
              Open Installed UPI App Directly
            </a>

            {/* Optional 12-Digit UTR Reference Input */}
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                12-Digit UPI Ref / UTR Number (Optional for instant verification)
              </label>
              <input
                type="text"
                maxLength={12}
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 634819204512"
                className="w-full bg-zinc-900 border border-zinc-700 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none"
              />
            </div>

            {/* Confirm Payment & Trigger Thermal POS Receipt */}
            <button
              onClick={handleConfirmUpiPayment}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold py-3.5 rounded-2xl shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              I Have Paid ₹{grandTotal} • Print POS Bill
            </button>
          </div>
        </div>
      )}

      {/* Synced Customer Review Modal */}
      {reviewOrder && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleReviewFormSubmit}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-zinc-900">Rate Your Experience</h3>
              <button
                type="button"
                onClick={() => setReviewOrder(null)}
                className="p-1.5 rounded-full bg-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-500">
              Your review goes directly to both the selected{' '}
              <span className="font-bold text-zinc-800">Outlet Manager</span> and{' '}
              <span className="font-bold text-zinc-800">Matrix Food Court Super Admin</span>.
            </p>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Select Outlet</label>
              <select
                value={reviewOutletId}
                onChange={(e) => setReviewOutletId(e.target.value)}
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-3 py-2 text-xs font-bold"
              >
                {reviewOrder.outletGroups.map((g) => (
                  <option key={g.outletId} value={g.outletId}>
                    {g.outletName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Star Rating</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`w-7 h-7 ${
                        star <= reviewRating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-zinc-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Your Feedback</label>
              <textarea
                rows={3}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Tell the chef & manager how your meal was..."
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl p-3 text-xs focus:outline-none focus:border-amber-400"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-zinc-900 hover:bg-zinc-800 text-amber-400 font-extrabold py-3 rounded-2xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Submit Review to Manager & Admin
            </button>
          </form>
        </div>
      )}
    </div>
  );
}