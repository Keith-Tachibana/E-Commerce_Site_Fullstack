import React, { Component } from "react";
import { Link } from "react-router-dom";

class ProductDetails extends Component {
  constructor(props) {
    super(props);
    this.state = {
      product: null,
      error: null,
      artist: "",
      album: "",
      year: "",
      quantity: 1,
    };
    this.handlePlus = this.handlePlus.bind(this);
    this.handleMinus = this.handleMinus.bind(this);
  }

  componentDidMount() {
    const { params } = this.props;
    this.getSpecificProduct(params.productId);
  }

  componentDidUpdate(prevProps) {
    const { productId } = this.props.params;
    if (productId !== prevProps.params.productId) {
      this.setState({ product: null, error: null, quantity: 1 });
      this.getSpecificProduct(productId);
    }
  }

  async getSpecificProduct(id) {
    try {
      const response = await fetch(`/api/products/${id}`);
      const product = await response.json();
      if (!response.ok) {
        this.setState({
          error: product.error || "Unable to load this product.",
        });
        return;
      }
      this.setState(
        {
          product,
        },
        () => this.getInfo(),
      );
    } catch (error) {
      console.error(error.message);
      this.setState({ error: "Unable to load this product." });
    }
  }

  getInfo() {
    const { product } = this.state;
    const [artist = "", rest = ""] = product.name.split(":");
    const [album = "", yearPart = ""] = rest.split("(");
    this.setState({
      artist,
      album,
      year: yearPart.slice(0, 4),
    });
  }

  handlePlus() {
    this.setState((prev) => ({
      quantity: prev.quantity + 1,
    }));
  }

  handleMinus() {
    this.setState((prev) => ({
      quantity: Math.max(1, prev.quantity - 1),
    }));
  }

  render() {
    const { product, quantity, error } = this.state;
    const { addToCart, cart } = this.props;
    const subTotal = cart.reduce(
      (accumulator, item) => accumulator + item.price * item.quantity,
      0,
    );
    const cartItems = cart.map((cartItem) => {
      return (
        <tr key={cartItem.cartItemId}>
          <td>
            <small>{cartItem.quantity}</small>
          </td>
          <td>
            <small>{cartItem.name}</small>
          </td>
          <td>
            <small>{(cartItem.price / 100).toFixed(2)}</small>
          </td>
          <td>
            <small>
              {((cartItem.quantity * cartItem.price) / 100).toFixed(2)}
            </small>
          </td>
        </tr>
      );
    });
    if (error) {
      return (
        <div className="m-4">
          <strong>{error}</strong>
        </div>
      );
    } else if (!product) {
      return (
        <div>
          <strong>Loading...</strong>
        </div>
      );
    } else {
      return (
        <React.Fragment>
          <div className="container-fluid px-4">
            <div className="row">
              <Link to="/" className="text-muted">
                <h5
                  className="back-button mt-4 ml-4"
                  style={{ display: "flex", justifyContent: "flex-start" }}>
                  <i className="fas fa-chevron-left mr-2 py-1"></i>
                  Back to catalog
                </h5>
              </Link>
            </div>
            <div className="row gy-4">
              <main className="col-12 col-sm-7 col-xl-5 main-detail">
                <h1 className="my-2 ml-4">{this.state.artist}:</h1>
                <h2 className="my-2 ml-4">
                  <em>{this.state.album}</em> ({this.state.year})
                </h2>
                <h3 className="text-secondary my-4 ml-4">
                  ${(product.price / 100).toFixed(2)}
                </h3>
                <h6 className="mx-4 my-2">
                  <strong>Verdict: </strong>&quot;{product.shortDescription}
                  .&quot;
                </h6>
                <p className="ml-4 text-justify">{product.longDescription}</p>
              </main>
              <section className="col-12 col-sm-5 col-xl-4 section-detail pb-2">
                <div className="my-3 ml-4">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="img-fluid"
                  />
                </div>
                <button
                  type="button"
                  name="minus"
                  className="ml-4"
                  disabled={quantity <= 1}
                  onClick={this.handleMinus}>
                  &minus;
                </button>
                <span className="px-4">{quantity}</span>
                <button type="button" name="plus" onClick={this.handlePlus}>
                  +
                </button>
                <button
                  className="btn btn-primary ml-4"
                  type="button"
                  name="add"
                  onClick={() => addToCart(product, quantity)}>
                  Add To Cart
                </button>
              </section>
              <div className="col-12 col-xl-3 mt-4 mt-xl-0">
                <aside>
                  <div className="my-2 text-center">
                    <strong>
                      <u>Cart Summary</u>
                    </strong>
                  </div>
                  {cart.length === 0 ? (
                    <p className="text-center">
                      <em>Your cart is currently empty.</em>
                    </p>
                  ) : (
                    <table
                      id="summary-table"
                      className="table table-sm table-borderless">
                      <thead>
                        <tr>
                          <td>
                            <small>
                              <strong>
                                <u>Qty.</u>
                              </strong>
                            </small>
                          </td>
                          <td>
                            <small>
                              <strong>
                                <u>Item</u>
                              </strong>
                            </small>
                          </td>
                          <td>
                            <small>
                              <strong>
                                <u>Price</u>
                              </strong>
                            </small>
                          </td>
                          <td>
                            <small>
                              <strong>
                                <u>Cost</u>
                              </strong>
                            </small>
                          </td>
                        </tr>
                      </thead>
                      <tbody>{cartItems}</tbody>
                      <tfoot>
                        <tr>
                          <td colSpan="3">
                            <small>
                              <strong>Sub-Total:</strong>
                            </small>
                          </td>
                          <td>
                            <small>
                              <strong>{(subTotal / 100).toFixed(2)}</strong>
                            </small>
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  )}
                </aside>
              </div>
            </div>
          </div>
        </React.Fragment>
      );
    }
  }
}

export default ProductDetails;
