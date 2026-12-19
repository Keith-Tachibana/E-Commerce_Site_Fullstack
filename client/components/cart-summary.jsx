import React, { Component } from 'react';
import { Link } from 'react-router-dom';

import CartSummaryItem from './cart-summary-item';

const formatPrice = cents => `$${(cents / 100).toFixed(2)}`;

class CartSummary extends Component {
  render() {
    const { cart, deleteItem, updateQuantity } = this.props;
    const itemCount = cart.reduce((count, item) => count + item.quantity, 0);
    const total = cart.reduce((accumulator, item) => accumulator + item.price * item.quantity, 0);
    const subtotal = (
      <React.Fragment>
        Subtotal ({itemCount} {itemCount === 1 ? 'item' : 'items'}):{' '}
        <strong className="cart-subtotal-amount">{formatPrice(total)}</strong>
      </React.Fragment>
    );

    if (cart.length === 0) {
      return (
        <div className="cart-page">
          <div className="cart-layout">
            <section className="cart-panel cart-main">
              <h1 className="cart-title">Your cart is empty</h1>
              <p className="cart-empty-text">
                Nothing here yet. Head back to the catalog to find your next favorite album.
              </p>
              <Link to="/" className="cart-checkout-btn cart-checkout-btn-inline">
                Continue shopping
              </Link>
            </section>
          </div>
        </div>
      );
    }

    return (
      <div className="cart-page">
        <div className="cart-layout">
          <section className="cart-panel cart-main" aria-labelledby="cart-title">
            <h1 id="cart-title" className="cart-title">Shopping Cart</h1>
            <div className="cart-price-heading" aria-hidden="true">Price</div>
            <ul className="cart-list">
              {cart.map(cartItem => (
                <CartSummaryItem
                  key={cartItem.cartItemId}
                  item={cartItem}
                  deleteItem={deleteItem}
                  updateQuantity={updateQuantity} />
              ))}
            </ul>
            <p className="cart-subtotal cart-subtotal-bottom">{subtotal}</p>
          </section>
          <aside className="cart-panel cart-sidebar" aria-label="Order summary">
            <p className="cart-subtotal">{subtotal}</p>
            <Link to="/checkout" className="cart-checkout-btn">
              Proceed to checkout
            </Link>
            <Link to="/" className="cart-continue-link">
              <i className="fas fa-chevron-left mr-1"></i> Continue shopping
            </Link>
          </aside>
        </div>
      </div>
    );
  }
}

export default CartSummary;
