document.addEventListener('DOMContentLoaded', () => {
  // Add any admin-specific JavaScript functionality here
  // For example, confirmation dialogs for delete actions
  
  const deleteButtons = document.querySelectorAll('.btn-danger');
  
  deleteButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      const confirmDelete = confirm('Are you sure you want to delete this?');
      if (!confirmDelete) {
        e.preventDefault();
      }
    });
  });
});