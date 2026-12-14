import CategoryItem from "./CategoryItem";
import Image from "next/image";
import Heading from "./Heading";
import { getStoreApi } from "@/lib/server-api";

const icons: Record<string, string> = {
  "smart-phones": "phone icon.png", "tablets": "tablet icon.png", "computers": "laptop icon.png",
  "smart-watches": "smart watch.png", "cameras": "camera icon.png", "accessories": "mouse icon.png",
  "earbuds": "ear buds icon.png", "headphones": "headphone icon.png", "speakers": "headphone icon.png",
};
export default async function CategoryMenu() {
  const response = await getStoreApi("/api/storefront/v1/categories");
  const result: {items?: {id: string; name: string}[]} = response.ok ? await response.json() : {};
  if (!result.items?.length) return null;
  return <section className="bg-blue-600 py-9">
    <Heading title="BROWSE CATEGORIES" />
    <div className="mx-auto grid max-w-screen-2xl grid-cols-2 gap-4 px-5 pt-7 md:grid-cols-4 xl:grid-cols-5">
      {result.items.map((item) => <CategoryItem key={item.id} title={item.name.split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")} href={`/shop/${encodeURIComponent(item.name)}`}>
        <Image src={`/${icons[item.name] || "mouse icon.png"}`} width={42} height={42} alt="" />
      </CategoryItem>)}
    </div>
  </section>;
}
