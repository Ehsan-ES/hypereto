import React from "react";
import {
  Apple, ArrowDownWideNarrow, ArrowLeft, ArrowLeftRight, ArrowUpLeft,
  BadgeCheck, BookOpen, BriefcaseBusiness, Camera, Check, ChevronDown,
  ChevronLeft, ChevronRight, Circle, CircleHelp, Clock3, Coffee, Cookie,
  Droplet, ExternalLink, Flower2, Handshake, Headphones, Heart, House,
  LayoutDashboard, Leaf, LoaderCircle, LogOut, Menu, Moon, Newspaper,
  Package, Pause, Pencil, Play, Plus, RefreshCw, Search, Send, Shapes,
  ShieldCheck, ShoppingBag, ShoppingBasket, ShoppingCart, SlidersHorizontal,
  Store, Sun, Trash2, Truck, UserRound, Warehouse, X,
} from "lucide-react";

const iconMap = {
  add: Plus, arrow_back: ArrowLeft, business_center: BriefcaseBusiness,
  check: Check, chevron_left: ChevronLeft, chevron_right: ChevronRight,
  close: X, compare_arrows: ArrowLeftRight, dark_mode: Moon, delete: Trash2,
  eco: Leaf, edit: Pencil, favorite: Heart, headset_mic: Headphones,
  inventory_2: Package, keyboard_arrow_down: ChevronDown, light_mode: Sun,
  local_shipping: Truck, logout: LogOut, menu: Menu, menu_book: BookOpen,
  north_west: ArrowUpLeft, open_in_new: ExternalLink, pause: Pause,
  person: UserRound, photo_camera: Camera, play_arrow: Play,
  progress_activity: LoaderCircle, refresh: RefreshCw, schedule: Clock3,
  search: Search, send: Send, shopping_bag: ShoppingBag,
  shopping_cart: ShoppingCart, sort: ArrowDownWideNarrow, storefront: Store,
  tune: SlidersHorizontal, verified: BadgeCheck, verified_user: ShieldCheck,
  currency_exchange: ArrowLeftRight, receipt_long: Package, web: House,
  orders: Package,
  apple: Apple, nutrition: Apple, water_drop: Droplet, oil_barrel: Droplet,
  grocery: ShoppingBasket, spa: Flower2, cookie: Cookie, local_cafe: Coffee,
  coffee: Coffee, hive: Shapes, category: Shapes, home: House, article: Newspaper,
  handshake: Handshake, contact_support: CircleHelp, circle: Circle,
  dashboard: LayoutDashboard, warehouse: Warehouse, monitoring: LayoutDashboard,
  error: CircleHelp, check_circle: BadgeCheck, add_box: Package,
  edit_note: Pencil, perm_media: Camera,
};

export default function MaterialIcon({ name, size = 18, className = "", ...props }) {
  const Icon = iconMap[name] || CircleHelp;
  return (
    <Icon
      className={`material-symbols-rounded local-icon ${className}`}
      size={size}
      strokeWidth={2}
      aria-hidden="true"
      {...props}
    />
  );
}

export const icons = {
  ArrowDownWideNarrow: (props) => <MaterialIcon name="sort" {...props} />,
  ArrowLeft: (props) => <MaterialIcon name="arrow_back" {...props} />,
  ArrowLeftRight: (props) => <MaterialIcon name="compare_arrows" {...props} />,
  ArrowUpLeft: (props) => <MaterialIcon name="north_west" {...props} />,
  BadgeCheck: (props) => <MaterialIcon name="verified" {...props} />,
  BookOpen: (props) => <MaterialIcon name="menu_book" {...props} />,
  Check: (props) => <MaterialIcon name="check" {...props} />,
  ChevronDown: (props) => <MaterialIcon name="keyboard_arrow_down" {...props} />,
  ChevronLeft: (props) => <MaterialIcon name="chevron_left" {...props} />,
  ChevronRight: (props) => <MaterialIcon name="chevron_right" {...props} />,
  Clock3: (props) => <MaterialIcon name="schedule" {...props} />,
  Headphones: (props) => <MaterialIcon name="headset_mic" {...props} />,
  Heart: (props) => <MaterialIcon name="favorite" {...props} />,
  Instagram: (props) => <MaterialIcon name="photo_camera" {...props} />,
  Leaf: (props) => <MaterialIcon name="eco" {...props} />,
  Linkedin: (props) => <MaterialIcon name="business_center" {...props} />,
  Menu: (props) => <MaterialIcon name="menu" {...props} />,
  Moon: (props) => <MaterialIcon name="dark_mode" {...props} />,
  PackageCheck: (props) => <MaterialIcon name="inventory_2" {...props} />,
  Pause: (props) => <MaterialIcon name="pause" {...props} />,
  Play: (props) => <MaterialIcon name="play_arrow" {...props} />,
  Plus: (props) => <MaterialIcon name="add" {...props} />,
  Search: (props) => <MaterialIcon name="search" {...props} />,
  Send: (props) => <MaterialIcon name="send" {...props} />,
  ShieldCheck: (props) => <MaterialIcon name="verified_user" {...props} />,
  ShoppingBag: (props) => <MaterialIcon name="shopping_bag" {...props} />,
  ShoppingCart: (props) => <MaterialIcon name="shopping_cart" {...props} />,
  Sun: (props) => <MaterialIcon name="light_mode" {...props} />,
  Truck: (props) => <MaterialIcon name="local_shipping" {...props} />,
  UserRound: (props) => <MaterialIcon name="person" {...props} />,
  X: (props) => <MaterialIcon name="close" {...props} />,
};
