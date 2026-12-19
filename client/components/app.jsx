import React, { Component } from 'react';
import { BrowserRouter as Router, Route, Switch } from 'react-router-dom';

import Header from './header';
import ProductList from './product-list';
import ProductDetails from './product-details';
import CartSummary from './cart-summary';
import CheckoutForm from './checkout-form';

class App extends Component {
  constructor(props) {
    super(props);
    this.state = {
      message: null,
      isLoading: true,
      cart: []
    };
    this.addToCart = this.addToCart.bind(this);
    this.placeOrder = this.placeOrder.bind(this);
    this.deleteItem = this.deleteItem.bind(this);
    this.updateQuantity = this.updateQuantity.bind(this);
  }

  componentDidMount() {
    fetch('/api/health-check')
      .then(res => res.json())
      .then(data => this.setState({ message: data.message || data.error }))
      .catch(err => this.setState({ message: err.message }))
      .finally(() => this.setState({ isLoading: false }));
    this.getCartItems();
  }

  async getCartItems() {
    try {
      const response = await fetch('/api/cart');
      const cart = await response.json();
      if (!response.ok) throw new Error(cart.error);
      this.setState({
        cart
      });
    } catch (error) {
      console.error(error.message);
    }
  }

  async addToCart(product, quantity) {
    try {
      const productAdded = {
        productId: product.productId,
        quantity
      };
      const headers = new Headers();
      headers.append('Content-Type', 'application/json');
      const response = await fetch('/api/cart', {
        method: 'POST',
        body: JSON.stringify(productAdded),
        headers
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error);
      this.setState(previous => {
        const alreadyInCart = previous.cart.some(item => item.cartItemId === json.cartItemId);
        return {
          cart: alreadyInCart
            ? previous.cart.map(item => item.cartItemId === json.cartItemId ? json : item)
            : [...previous.cart, json]
        };
      }, () => {
        alert(`${json.name} added to cart!`);
      });
    } catch (error) {
      console.error(error.message);
      alert('Sorry, that item could not be added to your cart.');
    }
  }

  async placeOrder(order) {
    try {
      const headers = new Headers();
      headers.append('Content-Type', 'application/json');
      const response = await fetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify(order),
        headers
      });
      if (!response.ok) {
        const json = await response.json();
        throw new Error(json.error);
      }
      this.setState({
        cart: []
      });
      return true;
    } catch (error) {
      console.error(error.message);
      alert('Sorry, your order could not be placed.');
      return false;
    }
  }

  async deleteItem(cartItemId) {
    try {
      const response = await fetch(`/api/cartItems/${cartItemId}`, {
        method: 'DELETE'
      });
      if (!response.ok) {
        const json = await response.json();
        throw new Error(json.error);
      }
      this.setState(previous => ({
        cart: previous.cart.filter(item => item.cartItemId !== cartItemId)
      }));
      return true;
    } catch (error) {
      console.error(error.message);
      return false;
    }
  }

  async updateQuantity(cartItemId, quantity) {
    try {
      const headers = new Headers();
      headers.append('Content-Type', 'application/json');
      const response = await fetch(`/api/cartItems/${cartItemId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
        headers
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error);
      this.setState(previous => ({
        cart: previous.cart.map(item => item.cartItemId === cartItemId
          ? { ...item, quantity: json.quantity }
          : item)
      }));
    } catch (error) {
      console.error(error.message);
      alert('Sorry, the quantity could not be updated.');
    }
  }

  render() {
    const cartItemCount = this.state.cart.reduce((count, item) => count + item.quantity, 0);
    return (
      <Router>
        <Header
          cartItemCount={cartItemCount} />
        <Switch>
          <Route path="/cart" render={props =>
            <CartSummary
              deleteItem={this.deleteItem}
              updateQuantity={this.updateQuantity}
              cart={this.state.cart} />
          } />
          <Route path="/checkout" render={props =>
            <CheckoutForm
              {...props}
              cart={this.state.cart}
              placeOrder={this.placeOrder} />
          } />
          <Route path="/:productId(\d+)" render={props =>
            <ProductDetails
              cart={this.state.cart}
              params={props.match.params}
              addToCart={this.addToCart} />
          } />
          <Route exact path="/" render={props =>
            <ProductList />
          } />
          <Route render={() => <div className="m-4 h1"><em>404:</em> Page not found</div>} />
        </Switch>
      </Router>
    );
  }
}

export default App;
