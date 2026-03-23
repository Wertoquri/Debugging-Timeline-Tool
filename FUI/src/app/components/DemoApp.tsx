import { useState } from 'react';
import { ShoppingCart, Plus, Trash2 } from 'lucide-react';

interface Product {
  id: number;
  name: string;
  price: number;
}

interface DemoAppProps {
  onEvent: (event: any) => void;
}

const products: Product[] = [
  { id: 1, name: 'Wireless Headphones', price: 99.99 },
  { id: 2, name: 'Smart Watch', price: 249.99 },
  { id: 3, name: 'Laptop Stand', price: 49.99 },
  { id: 4, name: 'Mechanical Keyboard', price: 129.99 },
];

export function DemoApp({ onEvent }: DemoAppProps) {
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [error, setError] = useState<string | null>(null);

  const addToCart = (product: Product) => {
    onEvent({
      type: 'function',
      label: 'addToCart',
      payload: { productId: product.id, productName: product.name },
      timestamp: Date.now(),
    });

    // Simulate async operation
    onEvent({
      type: 'async',
      label: 'Fetching cart data',
      payload: { action: 'fetch', endpoint: '/cart' },
      timestamp: Date.now(),
    });

    // Simulate API call
    setTimeout(() => {
      onEvent({
        type: 'api',
        label: 'POST /cart/add',
        payload: { product, status: 200 },
        timestamp: Date.now(),
      });

      setCart((prev) => {
        const existing = prev.find((item) => item.product.id === product.id);
        const newCart = existing
          ? prev.map((item) =>
              item.product.id === product.id
                ? { ...item, quantity: item.quantity + 1 }
                : item
            )
          : [...prev, { product, quantity: 1 }];

        onEvent({
          type: 'state',
          label: 'Cart Updated',
          payload: { before: prev, after: newCart },
          timestamp: Date.now(),
        });

        return newCart;
      });
    }, 300);
  };

  const removeFromCart = (productId: number) => {
    onEvent({
      type: 'function',
      label: 'removeFromCart',
      payload: { productId },
      timestamp: Date.now(),
    });

    setCart((prev) => {
      const newCart = prev.filter((item) => item.product.id !== productId);
      
      onEvent({
        type: 'state',
        label: 'Cart Updated',
        payload: { before: prev, after: newCart },
        timestamp: Date.now(),
      });

      return newCart;
    });
  };

  const simulateError = () => {
    onEvent({
      type: 'api',
      label: 'POST /checkout',
      payload: { cart, status: 500 },
      timestamp: Date.now(),
    });

    const errorMsg = 'Payment service unavailable (500)';
    setError(errorMsg);

    onEvent({
      type: 'error',
      label: 'Checkout Failed',
      payload: { message: errorMsg, stack: 'PaymentError: Service unavailable' },
      timestamp: Date.now(),
    });

    setTimeout(() => setError(null), 3000);
  };

  const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <div className="h-full bg-white overflow-auto">
      <div className="max-w-4xl mx-auto p-8">
        <div className="mb-8">
          <h1 className="mb-2">Demo E-commerce App</h1>
          <p className="text-[#717182]">
            Interact with this app to generate debugging events
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            ❌ {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div>
            <h3 className="mb-4">Products</h3>
            <div className="space-y-3">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between p-4 border border-[rgba(0,0,0,0.1)] rounded-lg hover:border-[rgba(0,0,0,0.2)] transition-colors"
                >
                  <div>
                    <p className="font-medium">{product.name}</p>
                    <p className="text-sm text-[#717182]">${product.price.toFixed(2)}</p>
                  </div>
                  <button
                    onClick={() => addToCart(product)}
                    className="flex items-center gap-2 px-4 py-2 bg-[#030213] text-white rounded-lg hover:bg-[#030213]/90 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" />
                Cart ({cart.length})
              </h3>
            </div>
            {cart.length === 0 ? (
              <div className="p-8 text-center text-[#717182] border border-dashed border-[rgba(0,0,0,0.1)] rounded-lg">
                Your cart is empty
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex items-center justify-between p-4 border border-[rgba(0,0,0,0.1)] rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{item.product.name}</p>
                      <p className="text-sm text-[#717182]">
                        ${item.product.price.toFixed(2)} × {item.quantity}
                      </p>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.product.id)}
                      className="p-2 text-[#717182] hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <div className="pt-4 border-t border-[rgba(0,0,0,0.1)]">
                  <div className="flex justify-between mb-4">
                    <span className="font-medium">Total:</span>
                    <span className="font-medium">${total.toFixed(2)}</span>
                  </div>
                  <button
                    onClick={simulateError}
                    className="w-full px-4 py-3 bg-[#030213] text-white rounded-lg hover:bg-[#030213]/90 transition-colors"
                  >
                    Checkout (Trigger Error)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}