export const products = [
 {id:1,name:"Studio Wireless Headphones",category:"Electronics",price:2999,old:3999,stock:12,image:"https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&q=85&fit=crop",description:"Immersive sound, softly cushioned ear cups and up to 30 hours of listening."},
 {id:2,name:"Everyday Canvas Backpack",category:"Accessories",price:1799,stock:16,image:"https://images.unsplash.com/photo-1553062407-98eebc060ba4?w=700&q=85&fit=crop",description:"A lightweight everyday carry with padded straps and a dedicated laptop pocket."},
 {id:3,name:"Cloud Runner Sneakers",category:"Fashion",price:2499,old:3299,stock:9,image:"https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700&q=85&fit=crop",description:"Flexible, breathable sneakers designed for daily movement."},
 {id:4,name:"Morning Ceramic Mug",category:"Home & Living",price:499,stock:20,image:"https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=700&q=85&fit=crop",description:"A beautifully rounded ceramic mug for your favourite daily brew."},
 {id:5,name:"Arc Wireless Mouse",category:"Electronics",price:899,stock:14,image:"https://images.unsplash.com/photo-1527814050087-3793815479db?w=700&q=85&fit=crop",description:"Quiet clicks, ergonomic contours and reliable wireless performance."},
 {id:6,name:"Lumen Desk Lamp",category:"Home & Living",price:1599,stock:8,image:"https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=700&q=85&fit=crop",description:"Warm ambient lighting with a clean silhouette for your workspace."},
 {id:7,name:"Classic Everyday Watch",category:"Accessories",price:1999,old:2599,stock:7,image:"https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=700&q=85&fit=crop",description:"A timeless analogue watch with a comfortable strap."},
 {id:8,name:"Essential Cotton Tee",category:"Fashion",price:799,stock:0,image:"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=700&q=85&fit=crop",description:"A relaxed cotton T-shirt with a soft finish."}
];
export const coupons={SAVE10:10,WELCOME15:15};
export function totals(items,coupon){
 const subtotal=items.reduce((sum,item)=>sum+products.find(p=>p.id===item.id).price*item.qty,0);
 const discount=Math.round(subtotal*(Object.hasOwn(coupons,coupon)?coupons[coupon]:0)/100);
 const shipping=subtotal===0||subtotal>=999?0:99;
 return {subtotal,discount,shipping,total:subtotal-discount+shipping};
}
