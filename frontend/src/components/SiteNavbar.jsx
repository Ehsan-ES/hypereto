// import React, { useState } from "react";
// import { useNavigate } from "react-router-dom";
// import { useCmsData } from "../storefront/CmsContext.jsx";
// import MaterialIcon from "./MaterialIcon.jsx";

// const fallbackItems = [
//   { label: "محصولات", icon: "category", route: "shop" },
//   { label: "صفحه اصلی", icon: "home", route: "home", color: "#e63946" },
//   { label: "فروشگاه", icon: "storefront", route: "shop", color: "#2e7d32" },
//   { label: "راه‌های ارتباطی", icon: "contact_support", route: "info-1" },
//   { label: "وبلاگ", icon: "article", route: "blog" },
//   { label: "امور تأمین‌کنندگان", icon: "handshake", route: "info-4" },
// ];

// const sortCats = (arr) =>
//   [...arr].sort((a, b) => {
//     const oa = a.sortOrder ?? 0;
//     const ob = b.sortOrder ?? 0;
//     if (oa !== ob) return oa - ob;
//     return String(a.name || "").localeCompare(String(b.name || ""), "fa");
//   });

// export default function SiteNavbar({ openPage, dark, setDark, cartCount, onCart }) {
//   const { products, categories, config } = useCmsData();
//   const navigate = useNavigate();
//   const [activeRootId, setActiveRootId] = useState(null);

//   const navItems =
//     Array.isArray(config.navItems) && config.navItems.length ? config.navItems : fallbackItems;

//   const sorted = sortCats(categories);
//   const roots = sorted.filter((c) => !c.parentId);
//   const activeRoot = roots.find((r) => r.id === activeRootId) || roots[0];
//   const subs = activeRoot ? sorted.filter((c) => c.parentId === activeRoot.id) : [];

//   const productsIn = (cat) =>
//     products.filter((p) => p.category === cat.name || p.categoryId === cat.id);

//   const goShop = (params = {}) => {
//     const qs = new URLSearchParams(params).toString();
//     navigate(`/shop${qs ? `?${qs}` : ""}`);
//   };

//   return (
//     <nav className="nav-shell">
//       <div className="container nav-inner">
//         <div className="nav-links">
//           {navItems.map((item) =>
//             item.label === "محصولات" ? (
//               <div
//                 className="nav-dropdown mega-menu-wrapper"
//                 key={item.label}
//                 onMouseLeave={() => setActiveRootId(null)}
//               >
//                 <button
//                   className="nav-item"
//                   style={{ "--nav-accent": item.color || "var(--brand-red)" }}
//                   onClick={() => openPage(item.route || "shop")}
//                 >
//                   <MaterialIcon name={item.icon || "category"} size={17} />
//                   {item.label}
//                   <MaterialIcon name="keyboard_arrow_down" size={14} />
//                 </button>
//                 {roots.length > 0 && (
//                   <div className="mega-menu">
//                     <div className="mega-menu__inner">
//                       <aside className="mega-menu__roots">
//                         {roots.map((root) => (
//                           <button
//                             key={root.id || root.name}
//                             className={`mega-menu__root ${activeRoot && activeRoot.id === root.id ? "active" : ""}`}
//                             onMouseEnter={() => setActiveRootId(root.id)}
//                             onClick={() => goShop({ category: root.name })}
//                           >
//                             <MaterialIcon name={root.iconName || "category"} size={15} />
//                             <span>{root.name}</span>
//                             <MaterialIcon name="chevron_left" size={13} />
//                           </button>
//                         ))}
//                       </aside>

//                       {activeRoot && (
//                         <section className="mega-menu__panel">
//                           <header className="mega-menu__panel-head">
//                             <button
//                               className="mega-menu__see-all"
//                               onClick={() => goShop({ category: activeRoot.name })}
//                             >
//                               همه محصولات {activeRoot.name}
//                               <MaterialIcon name="arrow_back" size={13} />
//                             </button>
//                           </header>

//                           {subs.length > 0 ? (
//                             <div className="mega-menu__columns">
//                               {subs.map((sub) => {
//                                 const grandchildren = sorted.filter((c) => c.parentId === sub.id);
//                                 const hasIcon = Boolean(sub.iconName);
//                                 const titleStyle = hasIcon
//                                   ? { display: "inline-flex", alignItems: "center", gap: "6px" }
//                                   : undefined;
//                                 if (grandchildren.length > 0) {
//                                   return (
//                                     <div key={sub.id || sub.name} className="mega-menu__col">
//                                       <button
//                                         className="mega-menu__col-title"
//                                         onClick={() => goShop({ category: sub.name })}
//                                         style={titleStyle}
//                                       >
//                                         {hasIcon && <MaterialIcon name={sub.iconName} size={15} />}
//                                         <span>{sub.name}</span>
//                                       </button>
//                                       <ul>
//                                         {grandchildren.map((gc) => (
//                                           <li key={gc.id || gc.name}>
//                                             <button onClick={() => goShop({ category: gc.name })}>
//                                               {gc.name}
//                                             </button>
//                                           </li>
//                                         ))}
//                                       </ul>
//                                     </div>
//                                   );
//                                 }
//                                 return (
//                                   <div
//                                     key={sub.id || sub.name}
//                                     className="mega-menu__col mega-menu__col--flat"
//                                   >
//                                     <button
//                                       className="mega-menu__col-title"
//                                       onClick={() => goShop({ category: sub.name })}
//                                       style={titleStyle}
//                                     >
//                                       {hasIcon && <MaterialIcon name={sub.iconName} size={15} />}
//                                       <span>{sub.name}</span>
//                                     </button>
//                                   </div>
//                                 );
//                               })}
//                             </div>
//                           ) : (
//                             <div className="mega-menu__products">
//                               {productsIn(activeRoot)
//                                 .slice(0, 12)
//                                 .map((p) => (
//                                   <button
//                                     key={p.id}
//                                     className="mega-menu__product"
//                                     onClick={() => navigate(`/products/${p.id}`)}
//                                   >
//                                     <span>{p.title}</span>
//                                   </button>
//                                 ))}
//                               {productsIn(activeRoot).length === 0 && (
//                                 <p className="mega-menu__empty mega-menu__empty--wide">
//                                   محصولی در این دسته ثبت نشده
//                                 </p>
//                               )}
//                             </div>
//                           )}
//                         </section>
//                       )}
//                     </div>
//                   </div>
//                 )}
//               </div>
//             ) : (
//               <button
//                 className={`nav-item ${item.label === "صفحه اصلی" ? "nav-home" : ""} ${item.label === "فروشگاه" ? "nav-store" : ""}`}
//                 style={{ "--nav-accent": item.color || "var(--brand-red)" }}
//                 key={item.label}
//                 onClick={() => openPage(item.route || "home")}
//               >
//                 <MaterialIcon name={item.icon || "circle"} size={17} />
//                 {item.label}
//               </button>
//             )
//           )}
//         </div>
//         <div className="nav-tools">
//           <button onClick={() => openPage("info-5")}>
//             <span className="order-follow-up-btn">
//               <MaterialIcon name="local_shipping" size={18} /> رهگیری سفارش
//             </span>
//           </button>
//           <button
//             className="round-tool"
//             onClick={() => setDark(!dark)}
//             aria-label="تغییر حالت نمایش"
//           >
//             <MaterialIcon name={dark ? "light_mode" : "dark_mode"} size={18} />
//           </button>
//           <button className="round-tool" aria-label="علاقه‌مندی‌ها">
//             <MaterialIcon name="favorite" size={18} />
//           </button>
//           <button className="round-tool" aria-label="مقایسه">
//             <MaterialIcon name="compare_arrows" size={18} />
//           </button>
//           <button className="cart-tool" aria-label="سبد خرید" onClick={onCart}>
//             <span className="basket-btn">
//               <MaterialIcon name="shopping_bag" size={18} /> سبد خرید
//             </span>
//             <b>{cartCount}</b>
//           </button>
//         </div>
//       </div>
//     </nav>
//   );
// }

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCmsData } from "../storefront/CmsContext.jsx";
import MaterialIcon from "./MaterialIcon.jsx";

const fallbackItems = [
  { label: "محصولات", icon: "category", route: "shop" },
  { label: "صفحه اصلی", icon: "home", route: "home", color: "#e63946" },
  { label: "فروشگاه", icon: "storefront", route: "shop", color: "#2e7d32" },
  { label: "راه‌های ارتباطی", icon: "contact_support", route: "info-1" },
  { label: "وبلاگ", icon: "article", route: "blog" },
  { label: "امور تأمین‌کنندگان", icon: "handshake", route: "info-4" },
];

const sortCats = (arr) =>
  [...arr].sort((a, b) => {
    const oa = a.sortOrder ?? 0;
    const ob = b.sortOrder ?? 0;
    if (oa !== ob) return oa - ob;
    return String(a.name || "").localeCompare(String(b.name || ""), "fa");
  });

/**
 * رندر بازگشتی یک گره از درخت دسته‌بندی (در مگامنو).
 * - اگر گره فرزند دارد: فرزندان را بازگشتی رندر می‌کند.
 * - اگر گره برگ است (فرزند ندارد): محصولات خود گره را نمایش می‌دهد.
 */
function MegaTree({ node, categories, products, depth = 0, visited = new Set(), onCategoryClick, onProductClick }) {
  const nodeId = node?.id;

  // محافظت در برابر حلقه در داده
  if (nodeId != null && visited.has(nodeId)) return null;
  // محافظت در برابر عمق بی‌نهایت
  if (depth > 8) return null;

  const children = nodeId != null
    ? categories.filter((c) => c.parentId === nodeId && c.id !== nodeId)
    : [];

  const isLeaf = children.length === 0;
  const productsInNode = isLeaf
    ? products.filter(
        (p) => (p.categoryId != null && p.categoryId === nodeId) || p.category === node.name
      )
    : [];

  const nextVisited = new Set(visited);
  if (nodeId != null) nextVisited.add(nodeId);

  return (
    <div className={`mega-tree__node mega-tree__node--depth-${Math.min(depth, 4)}`}>
      <button
        type="button"
        className="mega-tree__label"
        onClick={() => onCategoryClick(node.name)}
      >
        {node.iconName && depth < 2 && <MaterialIcon name={node.iconName} size={14} />}
        <span>{node.name}</span>
      </button>

      {!isLeaf && (
        <div className="mega-tree__children">
          {children.map((child) => (
            <MegaTree
              key={child.id ?? `${child.name}-${depth}`}
              node={child}
              categories={categories}
              products={products}
              depth={depth + 1}
              visited={nextVisited}
              onCategoryClick={onCategoryClick}
              onProductClick={onProductClick}
            />
          ))}
        </div>
      )}

      {isLeaf && productsInNode.length > 0 && (
        <ul className="mega-tree__products">
          {productsInNode.slice(0, 6).map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onProductClick(p)}>{p.title}</button>
            </li>
          ))}
          {productsInNode.length > 6 && (
            <li>
              <button
                type="button"
                className="mega-tree__more"
                onClick={() => onCategoryClick(node.name)}
              >
                همه ({productsInNode.length})
                <MaterialIcon name="arrow_back" size={11} />
              </button>
            </li>
          )}
        </ul>
      )}

      {isLeaf && productsInNode.length === 0 && (
        <p className="mega-tree__empty">محصولی ثبت نشده</p>
      )}
    </div>
  );
}

export default function SiteNavbar({ openPage, dark, setDark, cartCount, onCart }) {
  const { products, categories, config } = useCmsData();
  const navigate = useNavigate();
  const [activeRootId, setActiveRootId] = useState(null);

  const navItems =
    Array.isArray(config.navItems) && config.navItems.length ? config.navItems : fallbackItems;

  const sorted = sortCats(categories);
  const roots = sorted.filter((c) => !c.parentId);
  const activeRoot = roots.find((r) => r.id === activeRootId) || roots[0];
  const subs = activeRoot ? sorted.filter((c) => c.parentId === activeRoot.id) : [];

  const productsIn = (cat) =>
    products.filter((p) => p.category === cat.name || p.categoryId === cat.id);

  const goShop = (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    navigate(`/shop${qs ? `?${qs}` : ""}`);
  };

  return (
    <nav className="nav-shell">
      <div className="container nav-inner">
        <div className="nav-links">
          {navItems.map((item) =>
            item.label === "محصولات" ? (
              <div
                className="nav-dropdown mega-menu-wrapper"
                key={item.label}
                onMouseLeave={() => setActiveRootId(null)}
              >
                <button
                  className="nav-item"
                  style={{ "--nav-accent": item.color || "var(--brand-red)" }}
                  onClick={() => openPage(item.route || "shop")}
                >
                  <MaterialIcon name={item.icon || "category"} size={17} />
                  {item.label}
                  <MaterialIcon name="keyboard_arrow_down" size={14} />
                </button>
                {roots.length > 0 && (
                  <div className="mega-menu">
                    <div className="mega-menu__inner">
                      <aside className="mega-menu__roots">
                        {roots.map((root) => (
                          <button
                            key={root.id || root.name}
                            className={`mega-menu__root ${activeRoot && activeRoot.id === root.id ? "active" : ""}`}
                            onMouseEnter={() => setActiveRootId(root.id)}
                            onClick={() => goShop({ category: root.name })}
                          >
                            <MaterialIcon name={root.iconName || "category"} size={15} />
                            <span>{root.name}</span>
                            <MaterialIcon name="chevron_left" size={13} />
                          </button>
                        ))}
                      </aside>

                      {activeRoot && (
                        <section className="mega-menu__panel">
                          <header className="mega-menu__panel-head">
                            <button
                              className="mega-menu__see-all"
                              onClick={() => goShop({ category: activeRoot.name })}
                            >
                              همه محصولات {activeRoot.name}
                              <MaterialIcon name="arrow_back" size={13} />
                            </button>
                          </header>

                          {subs.length > 0 ? (
                            <div className="mega-menu__columns">
                              {subs.map((sub) => (
                                <div key={sub.id || sub.name} className="mega-menu__col">
                                  <MegaTree
                                    node={sub}
                                    categories={sorted}
                                    products={products}
                                    depth={0}
                                    onCategoryClick={(name) => goShop({ category: name })}
                                    onProductClick={(p) => navigate(`/products/${p.id}`)}
                                  />
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="mega-menu__products">
                              {productsIn(activeRoot)
                                .slice(0, 12)
                                .map((p) => (
                                  <button
                                    key={p.id}
                                    className="mega-menu__product"
                                    onClick={() => navigate(`/products/${p.id}`)}
                                  >
                                    <span>{p.title}</span>
                                  </button>
                                ))}
                              {productsIn(activeRoot).length === 0 && (
                                <p className="mega-menu__empty mega-menu__empty--wide">
                                  محصولی در این دسته ثبت نشده
                                </p>
                              )}
                            </div>
                          )}
                        </section>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                className={`nav-item ${item.label === "صفحه اصلی" ? "nav-home" : ""} ${item.label === "فروشگاه" ? "nav-store" : ""}`}
                style={{ "--nav-accent": item.color || "var(--brand-red)" }}
                key={item.label}
                onClick={() => openPage(item.route || "home")}
              >
                <MaterialIcon name={item.icon || "circle"} size={17} />
                {item.label}
              </button>
            )
          )}
        </div>
        <div className="nav-tools">
          <button onClick={() => openPage("info-5")}>
            <span className="order-follow-up-btn">
              <MaterialIcon name="local_shipping" size={18} /> رهگیری سفارش
            </span>
          </button>
          <button
            className="round-tool"
            onClick={() => setDark(!dark)}
            aria-label="تغییر حالت نمایش"
          >
            <MaterialIcon name={dark ? "light_mode" : "dark_mode"} size={18} />
          </button>
          <button className="round-tool" aria-label="علاقه‌مندی‌ها">
            <MaterialIcon name="favorite" size={18} />
          </button>
          <button className="round-tool" aria-label="مقایسه">
            <MaterialIcon name="compare_arrows" size={18} />
          </button>
          <button className="cart-tool" aria-label="سبد خرید" onClick={onCart}>
            <span className="basket-btn">
              <MaterialIcon name="shopping_bag" size={18} /> سبد خرید
            </span>
            <b>{cartCount}</b>
          </button>
        </div>
      </div>
    </nav>
  );
}