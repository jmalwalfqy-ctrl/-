import {
  Armchair,
  Footprints,
  LayoutGrid,
  Pill,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Utensils,
} from 'lucide-react';

export function CategoryIcon({
  categoryId,
  className = 'w-6 h-6',
}: {
  categoryId: string;
  className?: string;
}) {
  switch (categoryId) {
    case 'groceries':
      return <ShoppingBasket className={className} />;
    case 'clothing':
      return <Shirt className={className} />;
    case 'shoes':
      return <Footprints className={className} />;
    case 'electronics':
      return <Smartphone className={className} />;
    case 'furniture':
      return <Armchair className={className} />;
    case 'restaurants':
      return <Utensils className={className} />;
    case 'pharmacies':
      return <Pill className={className} />;
    case 'perfumes':
      return <Sparkles className={className} />;
    default:
      return <LayoutGrid className={className} />;
  }
}
