import React, { useState, useEffect } from 'react';
import { X, Plus, Minus, Check } from 'lucide-react';

export const CustomizationModal = ({ item, isOpen, onClose, onAddToCart }) => {
  if (!isOpen || !item) return null;

  const [quantity, setQuantity] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState([]);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [validationErrors, setValidationErrors] = useState([]);

  // Initialize with defaults on open
  useEffect(() => {
    if (item && item.customizationGroups) {
      const initial = [];
      for (const group of item.customizationGroups) {
        for (const opt of group.options) {
          if (opt.isDefault) {
            initial.push({
              groupName: group.name,
              optionName: opt.name,
              priceDeltaCents: opt.priceDeltaCents || 0
            });
          }
        }
      }
      setSelectedOptions(initial);
      setQuantity(1);
      setSpecialInstructions('');
      setValidationErrors([]);
    }
  }, [item]);

  const handleSingleSelect = (group, option) => {
    const withoutGroup = selectedOptions.filter(o => o.groupName !== group.name);
    setSelectedOptions([
      ...withoutGroup,
      {
        groupName: group.name,
        optionName: option.name,
        priceDeltaCents: option.priceDeltaCents || 0
      }
    ]);
  };

  const handleMultiSelect = (group, option) => {
    const isSelected = selectedOptions.some(
      o => o.groupName === group.name && o.optionName === option.name
    );

    if (isSelected) {
      setSelectedOptions(selectedOptions.filter(
        o => !(o.groupName === group.name && o.optionName === option.name)
      ));
    } else {
      const currentInGroup = selectedOptions.filter(o => o.groupName === group.name);
      if (group.maxSelections && currentInGroup.length >= group.maxSelections) {
        // Can't select more than max
        return;
      }
      setSelectedOptions([
        ...selectedOptions,
        {
          groupName: group.name,
          optionName: option.name,
          priceDeltaCents: option.priceDeltaCents || 0
        }
      ]);
    }
  };

  // Calculate live item price
  const extraDeltaCents = selectedOptions.reduce((sum, opt) => sum + (opt.priceDeltaCents || 0), 0);
  const unitPriceCents = (item.basePriceCents || 0) + extraDeltaCents;
  const totalPriceCents = unitPriceCents * quantity;

  const handleSubmit = () => {
    // Validate required groups
    const errors = [];
    for (const group of item.customizationGroups || []) {
      const count = selectedOptions.filter(o => o.groupName === group.name).length;
      if (group.required && count < (group.minSelections || 1)) {
        errors.push(`Please choose an option for "${group.name}".`);
      }
    }

    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    onAddToCart({
      menuItemId: item._id,
      name: item.name,
      basePriceCents: item.basePriceCents,
      quantity,
      selectedOptions,
      specialInstructions
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header / Hero */}
        <div className="relative h-48 sm:h-56 bg-slate-100 shrink-0">
          <img
            src={item.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'}
            alt={item.name}
            className="w-full h-full object-cover"
          />
          <button
            onClick={onClose}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white flex items-center justify-center transition-colors shadow-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Customization Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          <div>
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-xl font-extrabold text-slate-900">{item.name}</h2>
              <span className="text-lg font-bold text-slate-900 whitespace-nowrap">
                ${(item.basePriceCents / 100).toFixed(2)}
              </span>
            </div>
            {item.description && (
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.description}</p>
            )}

            {/* Dietary Tags */}
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {item.dietaryFlags?.isVegetarian && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Vegetarian</span>
              )}
              {item.dietaryFlags?.isVegan && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-800">Vegan</span>
              )}
              {item.dietaryFlags?.isGlutenFree && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Gluten-Free</span>
              )}
              {item.dietaryFlags?.isHalal && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">Halal</span>
              )}
              {item.dietaryFlags?.isSpicy && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">Spicy 🌶️</span>
              )}
            </div>
          </div>

          {/* Validation Errors */}
          {validationErrors.length > 0 && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl space-y-1">
              {validationErrors.map((err, i) => (
                <p key={i} className="text-xs font-semibold text-rose-700">⚠️ {err}</p>
              ))}
            </div>
          )}

          {/* Customization Groups */}
          {item.customizationGroups?.map((group) => {
            const isSingle = group.maxSelections === 1;
            return (
              <div key={group._id || group.name} className="border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{group.name}</h3>
                    {group.required && (
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded">
                        Required
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {isSingle ? 'Choose 1' : `Choose up to ${group.maxSelections}`}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {group.options.map((opt) => {
                    const isSelected = selectedOptions.some(
                      o => o.groupName === group.name && o.optionName === opt.name
                    );

                    return (
                      <div
                        key={opt.name}
                        onClick={() => isSingle ? handleSingleSelect(group, opt) : handleMultiSelect(group, opt)}
                        className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                          isSelected
                            ? 'border-brand-500 bg-brand-50/40 text-slate-900 font-medium'
                            : 'border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-4 h-4 rounded-${isSingle ? 'full' : 'md'} border flex items-center justify-center transition-colors ${
                              isSelected ? 'bg-brand-600 border-brand-600 text-white' : 'border-slate-300'
                            }`}
                          >
                            {isSelected && <Check className="w-2.5 h-2.5" />}
                          </div>
                          <span className="text-xs font-medium">{opt.name}</span>
                        </div>
                        {opt.priceDeltaCents > 0 && (
                          <span className="text-xs font-bold text-slate-700">
                            +${(opt.priceDeltaCents / 100).toFixed(2)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Special Instructions */}
          <div className="border-t border-slate-100 pt-4">
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Special Instructions
            </label>
            <textarea
              placeholder="e.g. Extra napkins, sauce on the side, well done..."
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              rows={2}
              maxLength={200}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-brand-500 outline-none resize-none"
            />
            <p className="text-[10px] text-slate-400 text-right mt-0.5">{specialInstructions.length}/200</p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/80 shrink-0 flex items-center justify-between gap-4">
          {/* Quantity Controls */}
          <div className="flex items-center border border-slate-300 bg-white rounded-xl shadow-sm">
            <button
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              disabled={quantity <= 1}
              className="p-2 text-slate-600 hover:text-slate-900 disabled:opacity-30"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-8 text-center text-sm font-bold text-slate-900">{quantity}</span>
            <button
              onClick={() => setQuantity(quantity + 1)}
              className="p-2 text-slate-600 hover:text-slate-900"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Add to Cart CTA */}
          <button
            onClick={handleSubmit}
            className="flex-1 py-3 px-6 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md shadow-brand-500/20 flex items-center justify-between transition-transform active:scale-[0.98]"
          >
            <span>Add to Cart</span>
            <span>${(totalPriceCents / 100).toFixed(2)}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
