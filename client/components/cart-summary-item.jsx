import React, { Component } from 'react';
import { Link } from 'react-router-dom';

const formatPrice = cents => `$${(cents / 100).toFixed(2)}`;

class CartSummaryItem extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isUpdating: false
    };
    this.handleDecrease = this.handleDecrease.bind(this);
    this.handleIncrease = this.handleIncrease.bind(this);
    this.handleDelete = this.handleDelete.bind(this);
  }

  async changeQuantity(quantity) {
    const { item, updateQuantity } = this.props;
    this.setState({ isUpdating: true });
    await updateQuantity(item.cartItemId, quantity);
    this.setState({ isUpdating: false });
  }

  handleDecrease() {
    const { item } = this.props;
    if (item.quantity <= 1) {
      this.handleDelete();
    } else {
      this.changeQuantity(item.quantity - 1);
    }
  }

  handleIncrease() {
    this.changeQuantity(this.props.item.quantity + 1);
  }

  async handleDelete() {
    const { item, deleteItem } = this.props;
    this.setState({ isUpdating: true });
    const deleted = await deleteItem(item.cartItemId);
    // On success this row unmounts, so only reset state if the delete failed.
    if (!deleted) this.setState({ isUpdating: false });
  }

  render() {
    const { item } = this.props;
    const { isUpdating } = this.state;
    const isLast = item.quantity <= 1;
    return (
      <li className={`cart-item${isUpdating ? ' cart-item-updating' : ''}`}>
        <Link to={`/${item.productId}`} className="cart-item-image">
          <img src={item.image} alt={item.name} />
        </Link>
        <div className="cart-item-details">
          <Link to={`/${item.productId}`} className="cart-item-name">{item.name}</Link>
          <div className="cart-item-price cart-item-price-mobile">{formatPrice(item.price)}</div>
          <p className="cart-item-desc">&quot;{item.shortDescription}.&quot;</p>
          <div className="cart-item-actions">
            <div className="cart-qty" role="group" aria-label={`Quantity of ${item.name}`}>
              <button
                type="button"
                className="cart-qty-btn"
                aria-label={isLast ? `Delete ${item.name}` : 'Decrease quantity'}
                disabled={isUpdating}
                onClick={this.handleDecrease}>
                <i className={isLast ? 'fas fa-trash-alt' : 'fas fa-minus'}></i>
              </button>
              <span className="cart-qty-value" aria-live="polite">{item.quantity}</span>
              <button
                type="button"
                className="cart-qty-btn"
                aria-label="Increase quantity"
                disabled={isUpdating}
                onClick={this.handleIncrease}>
                <i className="fas fa-plus"></i>
              </button>
            </div>
            <span className="cart-action-divider" aria-hidden="true"></span>
            <button
              type="button"
              className="cart-action-link"
              disabled={isUpdating}
              onClick={this.handleDelete}>
              Delete
            </button>
          </div>
        </div>
        <div className="cart-item-price cart-item-price-desktop">{formatPrice(item.price)}</div>
      </li>
    );
  }
}

export default CartSummaryItem;
