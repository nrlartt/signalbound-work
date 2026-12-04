document.addEventListener('DOMContentLoaded', function() {
  const coffeeCards = document.querySelectorAll('.coffee-card');
  const summaryElement = document.getElementById('selection-summary');
  let selectedCoffee = null;

  if (coffeeCards.length > 0) {
    coffeeCards.forEach(card => {
      card.addEventListener('click', function() {
        // Remove selected class from previously selected coffee
        if (selectedCoffee) {
          selectedCoffee.classList.remove('selected');
        }
        
        // Add selected class to clicked coffee
        this.classList.add('selected');
        selectedCoffee = this;
        
        // Update summary with coffee name and price
        const coffeeName = this.querySelector('.coffee-name').textContent;
        const coffeePrice = this.querySelector('.coffee-price').textContent;
        summaryElement.textContent = `Selected: ${coffeeName} - ${coffeePrice}`;
      });
    });
  }

  // Bind the shop button
  const shopButton = document.getElementById('shop-button');
  if (shopButton) {
    shopButton.addEventListener('click', function() {
      // In a real site, this would navigate to the shop
      // For now, we'll just log to console
      console.log('Shop button clicked');
    });
  }
});