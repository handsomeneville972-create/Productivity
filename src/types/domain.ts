export type Product = {
  id: number; name: string; brand: string; category: string;
  price: number; original_price: number | null; condition: string;
  processor: string; ram: string; storage: string; graphics: string;
  availability: string; stock: number; is_featured: boolean;
  image: string; rating: number; warranty_months: number; description: string;
};
export type Project = { id:number; title:string; category:string; description:string; image:string; client:string; completed_at:string; tags: unknown };
export type Quotation = { id:number; customer_name:string; customer_email:string; customer_phone:string; company:string | null; items: unknown; total:number; delivery_method:string; status:string; created_at:string; notes:string | null };
export type Order = { id:number; customer_name:string; customer_email:string; customer_phone:string; items: unknown; total:number; delivery_method:string; address:string; payment_method:string; payment_status:string; status:string; tracking_code:string; created_at:string };
export type Enquiry = { id:number; type:string; name:string; email:string; phone:string; message:string; created_at:string; status:string };
