import React, { useState } from 'react';
import { OUTLETS, INITIAL_MENU_ITEMS } from './data/menuData';
import CustomerPortal from './components/CustomerPortal';
import OutletManagerPanel from './components/OutletManagerPanel';
import SuperAdminDashboard from './components/SuperAdminDashboard';
import PosReceiptModal from './components/PosReceiptModal';
import { UtensilsCrossed, Store, ShieldCheck, Bell } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('customer');
  const [tableNumber, setTableNumber] = useState('07');
  const [menuItems, setMenuItems] = useState(INITIAL_MENU_ITEMS);
  const [cart, setCart] = useState({});
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [activeReceiptOrder, setActiveReceiptOrder] = useState(null);
  const [toastAlert, setToastAlert] = useState(null);

  const showToast = (message) => {
    setToastAlert(message);
    setTimeout(() => {
      setToastAlert(null);
    }, 4500);
  };

  // Add item to multi-outlet cart
  const handleAddToCart = (itemId) => {
    const item = menuItems.find((m) => m.id === itemId);
    if (!item || item.stock <= 0) return;

    setCart((prev) => {
      const currentQty = prev[itemId] || 0;
      if (currentQty >= item.stock) return prev;
      return { ...prev, [itemId]: currentQty + 1 };
    });
  };

  // Update cart item quantity
  const handleUpdateQty = (itemId, newQty) => {
    setCart((prev) => {
      if (newQty <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: newQty };
    });
  };

  // Prepaid Checkout: Decrement stock, split order by outlet, trigger POS thermal printer
  const handleCheckout = ({ groupedCart, subtotal, gst, grandTotal, paymentMethod }) => {
    const orderId = `MFC-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();
    const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Dynamic prep time based on max item prep time + active kitchen load
    const maxPrep = Math.max(
      8,
      ...groupedCart.flatMap((g) => g.items.map((it) => it.prepMins))
    );
    const estimatedMinutes = maxPrep + Math.min(6, orders.length * 2);

    const flatItems = groupedCart.flatMap((g) => g.items);

    const newOrder = {
      id: orderId,
      customerName: 'Swati Singh',
      tableNumber,
      paymentMethod,
      timestamp,
      createdAtMs: Date.now(),
      estimatedMinutes,
      subtotal,
      gst,
      grandTotal,
      items: flatItems,
      outletGroups: groupedCart.map((g) => ({
        ...g,
        status: 'Order Taken',
      })),
    };

    // Auto-decrement stock & increment order popularity count (ADBMS Trigger simulation)
    setMenuItems((prevMenu) =>
      prevMenu.map((item) => {
        const bought = flatItems.find((f) => f.id === item.id);
        if (!bought) return item;
        return {
          ...item,
          stock: Math.max(0, item.stock - bought.qty),
          orders: item.orders + bought.qty,
        };
      })
    );

    setOrders((prev) => [newOrder, ...prev]);
    setCart({});
    setActiveReceiptOrder(newOrder);
    showToast(`Order ${orderId} confirmed! Funds routed directly to ${groupedCart.length} outlet(s).`);
  };

  // Outlet Manager advances kitchen order status -> Real-time notification to Customer
  const handleUpdateOrderStatus = (orderId, outletId, nextStatus) => {
    setOrders((prevOrders) =>
      prevOrders.map((ord) => {
        if (ord.id !== orderId) return ord;
        const updatedGroups = ord.outletGroups.map((grp) =>
          grp.outletId === outletId ? { ...grp, status: nextStatus } : grp
        );
        return { ...ord, outletGroups: updatedGroups };
      })
    );

    const outletName = OUTLETS.find((o) => o.id === outletId)?.name || 'Outlet';
    if (nextStatus === 'Ready for Collection') {
      showToast(`🔔 Swati Singh (Table #${tableNumber}): Your ${outletName} order is READY FOR COLLECTION!`);
    } else {
      showToast(`👨‍🍳 ${outletName} is now preparing Order ${orderId}.`);
    }
  };

  // Outlet Manager restocks item
  const handleRestockItem = (itemId, addAmount) => {
    setMenuItems((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, stock: it.stock + addAmount } : it))
    );
    showToast(`Stock replenished (+${addAmount} units).`);
  };

  // Customer submits review -> Synced to BOTH Outlet Manager & Super Admin
  const handleSubmitReview = (reviewData) => {
    const newReview = {
      id: `REV-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ...reviewData,
    };
    setReviews((prev) => [newReview, ...prev]);
    showToast(`⭐ Thank you! Review sent to ${reviewData.outletName} Manager & Super Admin.`);
  };

  return (
    <div className="min-h-screen bg-[#F5F5F3] text-zinc-900 font-sans">
      {/* Top Role Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-zinc-200/80">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Brand Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-zinc-950 text-amber-400 flex items-center justify-center font-extrabold shadow-sm">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-zinc-950 block leading-none">
                MATRIX FOOD COURT
              </span>
              <span className="text-[10px] font-semibold text-zinc-500">
                Smart Table-Scan Ordering System
              </span>
            </div>
          </div>

          {/* 3-Portal Role Switcher */}
          <nav className="flex items-center bg-zinc-100 p-1 rounded-2xl border border-zinc-200/80">
            <button
              onClick={() => setActiveTab('customer')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                activeTab === 'customer'
                  ? 'bg-zinc-950 text-amber-400 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <UtensilsCrossed className="w-3.5 h-3.5" />
              Customer (Table #{tableNumber})
            </button>

            <button
              onClick={() => setActiveTab('manager')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                activeTab === 'manager'
                  ? 'bg-zinc-950 text-amber-400 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              Outlet Manager
            </button>

            <button
              onClick={() => setActiveTab('admin')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                activeTab === 'admin'
                  ? 'bg-zinc-950 text-amber-400 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Super Admin
            </button>
          </nav>
        </div>
      </header>

      {/* Real-Time Notification Toast */}
      {toastAlert && (
        <div className="fixed top-18 right-4 z-50 max-w-sm bg-zinc-950 text-white border border-amber-400/50 px-4 py-3 rounded-2xl shadow-2xl flex items-start gap-2.5 animate-bounce">
          <Bell className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs font-semibold leading-snug">{toastAlert}</p>
        </div>
      )}

      {/* Active Portal View */}
      <main>
        {activeTab === 'customer' && (
          <CustomerPortal
            outlets={OUTLETS}
            menuItems={menuItems}
            cart={cart}
            onAddToCart={handleAddToCart}
            onUpdateQty={handleUpdateQty}
            onCheckout={handleCheckout}
            activeOrders={orders}
            onOpenReceipt={(ord) => setActiveReceiptOrder(ord)}
            onSubmitReview={handleSubmitReview}
            tableNumber={tableNumber}
            setTableNumber={setTableNumber}
          />
        )}

        {activeTab === 'manager' && (
          <OutletManagerPanel
            outlets={OUTLETS}
            menuItems={menuItems}
            orders={orders}
            reviews={reviews}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onRestockItem={handleRestockItem}
          />
        )}

        {activeTab === 'admin' && (
          <SuperAdminDashboard
            outlets={OUTLETS}
            orders={orders}
            reviews={reviews}
            onJumpToCustomerTable={(tbl) => {
              setTableNumber(tbl);
              setActiveTab('customer');
              showToast(`Scanned QR for Table #${tbl}!`);
            }}
          />
        )}
      </main>

      {/* Animated Thermal POS Receipt & PDF Modal */}
      {activeReceiptOrder && (
        <PosReceiptModal
          order={activeReceiptOrder}
          onClose={() => setActiveReceiptOrder(null)}
        />
      )}
    </div>
  );
}