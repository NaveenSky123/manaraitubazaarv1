import { useState, useMemo } from 'react';
import { X, Minus, Plus, Trash2, Clock, CreditCard, MessageCircle, ExternalLink, ChevronDown, MapPin, Loader2 } from 'lucide-react';
import { useBreakfastCart } from '@/hooks/useBreakfastCart';
import { useAddress } from '@/hooks/useAddress';
import { useLocation } from '@/hooks/useLocation';
import { formatPrice, cn, generateOrderId, generateUPILink, generateBreakfastWhatsAppMessage } from '@/lib/utils';
import { toast } from 'sonner';

interface BreakfastCartSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onAddressClick: () => void;
}

const morningSlots = ['6:00 – 6:30 AM', '6:30 – 7:00 AM', '7:00 – 7:30 AM', '7:30 – 8:00 AM', '8:00 – 8:30 AM', '8:30 – 9:00 AM'];

export function BreakfastCartSheet({ isOpen, onClose, onAddressClick }: BreakfastCartSheetProps) {
  const { items, updateQuantity, removeFromCart, getGrandTotal, clearCart } = useBreakfastCart();
  const { address, hasAddress } = useAddress();
  const { location, isLoading: locationLoading, requestLocation, getGoogleMapsLink, hasAskedPermission } = useLocation();
  
  const [deliveryTime, setDeliveryTime] = useState('');
  const [upiTransactionId, setUpiTransactionId] = useState('');
  const [orderId] = useState(generateOrderId);
  const [showLocationPrompt, setShowLocationPrompt] = useState(false);
  const [locationDenied, setLocationDenied] = useState(false);

  const grandTotal = getGrandTotal();

  // Validation: all fields required + UPI transaction ID
  const canOrder = useMemo(() => {
    const hasBasics = hasAddress && items.length > 0 && deliveryTime;
    const hasValidTransaction = upiTransactionId.trim().length >= 6;
    return hasBasics && hasValidTransaction;
  }, [hasAddress, items.length, deliveryTime, upiTransactionId]);

  // Get missing fields for user feedback
  const getMissingFields = () => {
    const missing: string[] = [];
    if (!hasAddress) missing.push('Address');
    if (items.length === 0) missing.push('Cart items');
    if (!deliveryTime) missing.push('Time slot');
    if (!upiTransactionId.trim() || upiTransactionId.trim().length < 6) missing.push('UPI Transaction ID');
    return missing;
  };

  const handleRequestLocation = async () => {
    const result = await requestLocation();
    if (result) {
      toast.success('Location added successfully for delivery.');
      setShowLocationPrompt(false);
    } else {
      setLocationDenied(true);
      toast.info('Location not shared. Please ensure address is correct.');
      setShowLocationPrompt(false);
    }
  };

  const handleWhatsAppClick = () => {
    if (!canOrder) return;
    
    if (!hasAskedPermission && !location && !locationDenied) {
      setShowLocationPrompt(true);
      return;
    }
    
    proceedWithOrder();
  };

  const proceedWithOrder = () => {
    if (!canOrder || !address) return;

    const itemsList = items.map(item => ({
      name: item.product.name,
      quantity: item.quantity === 1 ? '1 Plate' : `${item.quantity} Plates`,
      price: item.product.price * item.quantity
    }));

    const locationLink = location ? getGoogleMapsLink() : null;
    const fullAddress = `${address.houseNo}, ${address.street}, ${address.village}, ${address.landMark}`;

    const message = generateBreakfastWhatsAppMessage(
      address.fullName,
      address.primaryMobile,
      address.alternateMobile || 'N/A',
      fullAddress,
      deliveryTime,
      itemsList,
      grandTotal,
      upiTransactionId.trim(),
      locationLink
    );

    const whatsappUrl = `https://wa.me/919494719306?text=${message}`;
    window.open(whatsappUrl, '_blank');
    
    toast.success('Breakfast order sent to WhatsApp!');
    clearCart();
    onClose();
  };

  const skipLocationAndProceed = () => {
    setLocationDenied(true);
    setShowLocationPrompt(false);
    toast.info('Location not shared. Please ensure address is correct.');
    proceedWithOrder();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 animate-fade-in">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-foreground/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Sheet */}
      <div className="absolute inset-0 top-12 bg-card rounded-t-3xl animate-slide-up shadow-float overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div>
            <h2 className="text-lg font-bold text-foreground">🍳 Breakfast Cart</h2>
            <p className="text-xs text-muted-foreground">టిఫిన్స్ కార్ట్</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-muted transition-all active:scale-90"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-4">
              <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
                <span className="text-4xl">🍽️</span>
              </div>
              <p className="text-lg font-semibold text-foreground">Breakfast Cart is Empty</p>
              <p className="text-sm text-muted-foreground text-center mt-1">
                Add some delicious tiffins to get started!
              </p>
            </div>
          ) : (
            <div className="p-4 space-y-6">
              {/* UPI Only Notice */}
              <div className="p-3 bg-secondary/15 rounded-xl border-2 border-secondary/40">
                <p className="text-sm font-bold text-secondary text-center">
                  🔔 Breakfast orders are accepted only via UPI payment.
                </p>
                <p className="text-xs text-secondary/80 text-center mt-1">
                  టిఫిన్స్ ఆర్డర్లు UPI పేమెంట్ ద్వారా మాత్రమే స్వీకరించబడతాయి.
                </p>
              </div>

              {/* Cart Items */}
              <div className="space-y-3">
                {items.map((item) => {
                  const itemPrice = item.product.price * item.quantity;
                  const plateText = item.quantity === 1 ? '1 Plate' : `${item.quantity} Plates`;
                  return (
                    <div key={item.product.id} className="flex gap-3 p-3 bg-muted rounded-xl">
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        className="w-16 h-16 rounded-lg object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-sm text-foreground truncate">
                          {item.product.name}
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          {formatPrice(item.product.price)} / plate
                        </p>
                        
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            onClick={() => {
                              if (item.quantity > 1) {
                                updateQuantity(item.product.id, item.quantity - 1);
                              }
                            }}
                            className="w-6 h-6 flex items-center justify-center rounded-full bg-card text-foreground"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-medium text-foreground min-w-[60px] text-center">
                            {plateText}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                            className="w-6 h-6 flex items-center justify-center rounded-full gradient-primary text-primary-foreground"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      
                      <div className="flex flex-col items-end justify-between">
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="p-1.5 rounded-full bg-destructive/10 text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <span className="text-sm font-bold text-secondary">
                          {formatPrice(itemPrice)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Address Check */}
              {!hasAddress && (
                <div className="p-4 bg-secondary/10 rounded-xl border border-secondary/30">
                  <p className="text-sm text-foreground font-medium mb-2">
                    Add delivery address to continue
                  </p>
                  <button
                    onClick={onAddressClick}
                    className="w-full py-2.5 rounded-lg gradient-secondary text-secondary-foreground text-sm font-semibold transition-all active:scale-95"
                  >
                    Add Address
                  </button>
                </div>
              )}

              {/* Delivery Time - Morning Only */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold text-foreground">
                    Morning Time Slot / ఉదయం సమయం
                  </span>
                </div>
                
                <div className="relative">
                  <select
                    value={deliveryTime}
                    onChange={(e) => setDeliveryTime(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all text-sm appearance-none cursor-pointer"
                  >
                    <option value="">Select Time Slot</option>
                    {morningSlots.map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                </div>
              </div>

              {/* Payment Instructions */}
              <div className="p-4 bg-primary/10 rounded-xl border-2 border-primary/30">
                <p className="text-sm font-bold text-primary mb-2">
                  Payment Instructions / చెల్లింపు సూచనలు:
                </p>
                <div className="space-y-2 text-xs text-foreground">
                  <p>• Pay the full amount via UPI to place your breakfast order.</p>
                  <p>• పూర్తి మొత్తాన్ని UPI ద్వారా చెల్లించాలి.</p>
                  <div className="mt-2 p-2 bg-secondary/15 rounded-lg border border-secondary/30">
                    <p className="font-semibold text-secondary">Please share the payment screenshot on WhatsApp for order confirmation.</p>
                    <p className="text-secondary/80 mt-1">ఆర్డర్ కన్ఫర్మేషన్ కోసం దయచేసి పేమెంట్ స్క్రీన్‌షాట్‌ను WhatsApp‌లో పంపించండి.</p>
                  </div>
                </div>
              </div>

              {/* Price Summary */}
              <div className="p-4 bg-muted rounded-xl space-y-2">
                <div className="flex justify-between">
                  <span className="font-bold text-foreground">Grand Total</span>
                  <span className="font-bold text-lg text-primary">{formatPrice(grandTotal)}</span>
                </div>
              </div>

              {/* Payment - UPI Only */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <CreditCard className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold text-foreground">
                    Payment (UPI Only) / చెల్లింపు (UPI మాత్రమే)
                  </span>
                </div>
                
                <div className="p-4 rounded-xl border-2 border-primary bg-primary/5">
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full border-2 border-primary flex items-center justify-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-foreground">Pay Now (UPI)</p>
                      <p className="text-xs text-muted-foreground">Pay full amount upfront</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* UPI Payment Button */}
              <a
                href={generateUPILink(grandTotal, orderId)}
                className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl font-semibold text-sm gradient-secondary text-secondary-foreground shadow-button transition-all active:scale-95"
              >
                <ExternalLink className="w-4 h-4" />
                Pay {formatPrice(grandTotal)} via UPI
              </a>

              {/* UPI Transaction ID Input */}
              <div>
                <label className="text-sm font-semibold text-foreground block mb-2">
                  UPI Transaction ID / ట్రాన్సాక్షన్ ID <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  value={upiTransactionId}
                  onChange={(e) => setUpiTransactionId(e.target.value)}
                  placeholder="Enter UPI Transaction ID (min 6 characters)"
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all text-sm"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Enter the transaction ID from your UPI payment confirmation
                </p>
              </div>

              {/* Location Status */}
              {location && (
                <div className="p-3 bg-available/10 rounded-xl border border-available/30 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-available" />
                  <span className="text-sm text-foreground">Location added for delivery</span>
                </div>
              )}

              {/* WhatsApp Order Button */}
              <button
                onClick={handleWhatsAppClick}
                disabled={!canOrder}
                className={cn(
                  "w-full py-4 rounded-xl font-bold text-base flex items-center justify-center gap-2 transition-all",
                  canOrder
                    ? "gradient-success text-primary-foreground shadow-button active:scale-95"
                    : "bg-muted text-muted-foreground cursor-not-allowed"
                )}
              >
                <MessageCircle className="w-5 h-5" />
                Confirm Breakfast Order on WhatsApp
              </button>

              {/* Missing fields feedback */}
              {!canOrder && (
                <div className="text-xs text-destructive text-center space-y-1">
                  <p className="font-medium">Missing: {getMissingFields().join(', ')}</p>
                </div>
              )}
            </div>
          )}
        </div>
        
        {/* Safe area padding */}
        <div className="h-6" />
      </div>

      {/* Location Permission Modal */}
      {showLocationPrompt && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in">
          <div className="absolute inset-0 bg-foreground/60" onClick={() => setShowLocationPrompt(false)} />
          <div className="relative bg-card rounded-2xl p-6 max-w-sm w-full shadow-float animate-slide-up">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full gradient-primary flex items-center justify-center mb-4">
                <MapPin className="w-8 h-8 text-primary-foreground" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">
                📍 Allow Location Access
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Allow location access for faster delivery. Your location will be used only for this order.
              </p>
              <p className="text-xs text-muted-foreground mb-6 bg-muted p-3 rounded-lg">
                మీ లొకేషన్ ఈ ఆర్డర్ కోసం మాత్రమే ఉపయోగించబడుతుంది.
              </p>
              
              <div className="flex flex-col gap-3 w-full">
                <button
                  onClick={handleRequestLocation}
                  disabled={locationLoading}
                  className="w-full py-3 rounded-xl font-semibold text-sm gradient-primary text-primary-foreground shadow-button transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  {locationLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Getting Location...
                    </>
                  ) : (
                    <>
                      <MapPin className="w-4 h-4" />
                      Allow Location
                    </>
                  )}
                </button>
                <button
                  onClick={skipLocationAndProceed}
                  className="w-full py-3 rounded-xl font-semibold text-sm bg-muted text-muted-foreground transition-all active:scale-95"
                >
                  Skip & Continue
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
