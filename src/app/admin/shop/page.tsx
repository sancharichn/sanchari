import { saveShopProduct } from "@/actions/shop";
import { ShopProductForm } from "@/components/admin/shop-product-form";
import { ShopOrderStatus } from "@/components/admin/shop-order-status";
import { getShopPhotos } from "@/lib/drive";
import { prisma } from "@/lib/prisma";
import { shopImageSrc } from "@/lib/shop-images";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

export default async function AdminShopPage() {
  const [products, orders, drivePhotos] = await Promise.all([
    prisma.shopProduct.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.shopOrder.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { items: true, user: { select: { name: true, email: true, phone: true } } } }),
    getShopPhotos(),
  ]);
  const openOrders = orders.filter((order) => !["COLLECTED", "CANCELLED"].includes(order.status)).length;
  return <main id="main" className="container py-10 md:py-14"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-signal">Commerce</p><h1 className="text-3xl font-bold">Pickup shop</h1><p className="mt-2 text-sm text-lichen">Manage products, confirm member orders and mark collections from one workspace.</p></div><div className="rounded-xl border border-signal/25 bg-signal/5 px-4 py-3"><p className="text-xs text-lichen">Open pickup orders</p><p className="text-2xl font-bold text-signal">{openOrders}</p></div></div>
    <section className="mt-9" aria-labelledby="orders-heading"><div className="flex items-end justify-between gap-4"><div><p className="text-sm text-signal">Fulfilment</p><h2 id="orders-heading" className="mt-1 text-2xl font-bold">Member orders</h2></div><p className="text-xs text-lichen">Newest first · last 100</p></div>{orders.length ? <div className="mt-5 grid gap-4">{orders.map((order) => <article key={order.id} className="rounded-panel border border-ridge bg-basalt p-5"><div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(14rem,.5fr)_13rem]"><div><div className="flex flex-wrap items-center gap-3"><h3 className="font-bold">{order.user.name || "Member"}</h3><span className="text-xs text-lichen">Order {order.id.slice(-8).toUpperCase()}</span></div><p className="mt-1 text-sm text-lichen">{order.user.email} · {order.user.phone || "No phone added"}</p><p className="mt-1 text-xs text-lichen">{order.createdAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>{order.pickupNote ? <p className="mt-3 rounded-lg border border-ridge p-3 text-sm">{order.pickupNote}</p> : null}</div><ul className="grid content-start gap-2 text-sm">{order.items.map((item) => <li key={item.id} className="flex justify-between gap-3"><span>{item.quantity} × {item.productName}{item.size ? ` · ${item.size}` : ""}</span><span>{money.format(Number(item.unitPrice) * item.quantity)}</span></li>)}<li className="mt-2 flex justify-between border-t border-ridge pt-2 font-bold"><span>Total</span><span className="text-signal">{money.format(Number(order.total))}</span></li></ul><ShopOrderStatus orderId={order.id} value={order.status} /></div></article>)}</div> : <p className="mt-5 rounded-panel border border-dashed border-ridge p-6 text-lichen">No pickup orders yet.</p>}</section>
    <section className="mt-14 border-t border-ridge pt-10" aria-labelledby="products-heading"><p className="text-sm text-signal">Catalogue</p><h2 id="products-heading" className="mt-1 text-2xl font-bold">Products and stock</h2><div className="mt-6 grid gap-5 lg:grid-cols-2">{products.map((product) => <ShopProductForm key={product.id} product={{ ...product, price: product.price.toString(), imagePreview: shopImageSrc(product.imageUrl) }} drivePhotos={drivePhotos} />)}<ShopProductForm drivePhotos={drivePhotos} /></div></section></main>;
}
