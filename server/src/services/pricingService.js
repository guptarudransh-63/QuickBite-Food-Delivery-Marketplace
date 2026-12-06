import { MenuItem } from '../models/MenuItem.js';
import { Restaurant } from '../models/Restaurant.js';
import { Promotion } from '../models/Promotion.js';

/**
 * Authoritative Pricing Service
 * All monetary calculations operate strictly in integer cents to prevent floating point inaccuracy.
 */
export const calculateCartPricing = async ({ items, restaurantId, promoCode = null, tipCents = 0, userId = null }) => {
  if (!items || !Array.isArray(items) || items.length === 0) {
    return {
      subtotalCents: 0,
      customizationCents: 0,
      discountCents: 0,
      deliveryFeeCents: 0,
      serviceFeeCents: 0,
      taxCents: 0,
      tipCents: 0,
      totalCents: 0,
      items: [],
      promoCodeApplied: null
    };
  }

  // 1. Fetch restaurant
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) {
    throw new Error('Restaurant not found');
  }

  let subtotalCents = 0;
  let totalCustomizationCents = 0;
  const verifiedItems = [];

  // 2. Fetch and verify each menuItem authoritatively from database
  for (const item of items) {
    const menuItemId = item.menuItem?._id || item.menuItem;
    const dbItem = await MenuItem.findById(menuItemId);

    if (!dbItem) {
      throw new Error(`Item ${item.name || menuItemId} is no longer available.`);
    }

    if (!dbItem.isAvailable) {
      throw new Error(`"${dbItem.name}" is currently sold out.`);
    }

    if (String(dbItem.restaurant) !== String(restaurantId)) {
      throw new Error(`Item "${dbItem.name}" does not belong to the selected restaurant.`);
    }

    // Verify customizations against dbItem's customization groups
    let itemCustomizationDeltaCents = 0;
    const verifiedSelectedOptions = [];

    const selectedOptions = item.selectedOptions || [];

    // Group selected options by groupName to enforce min/max rules
    const optionsByGroup = {};
    for (const opt of selectedOptions) {
      optionsByGroup[opt.groupName] = optionsByGroup[opt.groupName] || [];
      optionsByGroup[opt.groupName].push(opt.optionName);
    }

    for (const group of dbItem.customizationGroups || []) {
      const selections = optionsByGroup[group.name] || [];

      if (group.required && selections.length < (group.minSelections || 1)) {
        throw new Error(`Customization "${group.name}" is required for ${dbItem.name}`);
      }

      if (group.maxSelections && selections.length > group.maxSelections) {
        throw new Error(`Cannot select more than ${group.maxSelections} option(s) for "${group.name}"`);
      }

      // Check prices of selected options in this group
      for (const selName of selections) {
        const optionDef = group.options.find(o => o.name === selName);
        if (!optionDef) {
          throw new Error(`Option "${selName}" does not exist in "${group.name}"`);
        }
        itemCustomizationDeltaCents += optionDef.priceDeltaCents || 0;
        verifiedSelectedOptions.push({
          groupName: group.name,
          optionName: optionDef.name,
          priceDeltaCents: optionDef.priceDeltaCents || 0
        });
      }
    }

    const quantity = Math.max(1, parseInt(item.quantity, 10) || 1);
    const itemUnitTotalCents = dbItem.basePriceCents + itemCustomizationDeltaCents;
    const itemTotalCents = itemUnitTotalCents * quantity;

    subtotalCents += dbItem.basePriceCents * quantity;
    totalCustomizationCents += itemCustomizationDeltaCents * quantity;

    verifiedItems.push({
      menuItem: dbItem._id,
      name: dbItem.name,
      basePriceCents: dbItem.basePriceCents,
      quantity,
      selectedOptions: verifiedSelectedOptions,
      itemTotalCents,
      specialInstructions: item.specialInstructions ? String(item.specialInstructions).slice(0, 200) : ''
    });
  }

  const itemsSubtotalCents = subtotalCents + totalCustomizationCents;

  // 3. Discount calculation from promo code
  let discountCents = 0;
  let promoCodeApplied = null;

  if (promoCode) {
    const codeClean = String(promoCode).trim().toUpperCase();
    const promo = await Promotion.findOne({ code: codeClean, isActive: true });

    if (promo) {
      const now = new Date();
      if (now >= promo.startDate && now <= promo.endDate && promo.usageCount < promo.usageLimit) {
        // Check minimum order
        if (itemsSubtotalCents >= promo.minOrderCents) {
          // Check per-user limit if userId provided
          const userUsages = userId ? promo.usedBy.filter(u => String(u.user) === String(userId)).length : 0;
          if (userUsages < promo.perUserLimit) {
            if (promo.discountType === 'percentage') {
              discountCents = Math.round((itemsSubtotalCents * promo.discountValue) / 100);
            } else {
              discountCents = promo.discountValue;
            }

            if (promo.maxDiscountCents > 0 && discountCents > promo.maxDiscountCents) {
              discountCents = promo.maxDiscountCents;
            }

            // Discount cannot exceed subtotal
            discountCents = Math.min(discountCents, itemsSubtotalCents);
            promoCodeApplied = promo.code;
          }
        }
      }
    }
  }

  // 4. Delivery Fee
  const deliveryFeeCents = restaurant.deliveryFeeCents || 299;

  // 5. Service Fee (5% of discounted subtotal, minimum 150 cents / $1.50)
  const discountedSubtotal = Math.max(0, itemsSubtotalCents - discountCents);
  const serviceFeeCents = Math.max(150, Math.round(discountedSubtotal * 0.05));

  // 6. Taxes (standard 8.875% sales tax on food items subtotal)
  const taxCents = Math.round(discountedSubtotal * 0.08875);

  // 7. Tip
  const validTipCents = Math.max(0, parseInt(tipCents, 10) || 0);

  // 8. Final Total
  const totalCents = discountedSubtotal + deliveryFeeCents + serviceFeeCents + taxCents + validTipCents;

  return {
    subtotalCents: itemsSubtotalCents,
    customizationCents: totalCustomizationCents,
    discountCents,
    deliveryFeeCents,
    serviceFeeCents,
    taxCents,
    tipCents: validTipCents,
    totalCents,
    items: verifiedItems,
    promoCodeApplied
  };
};
