import jsPDF from 'jspdf';

interface InvoiceItem {
  name: string;
  quantity: number;
  unit: string;
  price: number;
  total: number;
}

interface InvoiceData {
  orderId: string;
  customerName: string;
  primaryMobile: string;
  alternateMobile?: string;
  address: string;
  village: string;
  mandal: string;
  district: string;
  pincode: string;
  items: InvoiceItem[];
  subtotal: number;
  deliveryFee: number;
  grandTotal: number;
  paidAmount: number;
  remainingAmount: number;
  paymentMethod: string;
  transactionId?: string;
  locationLink?: string;
  orderDate: string;
}

export function generateInvoicePDF(data: InvoiceData): void {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let yPos = 20;

  // Helper function for centered text
  const centerText = (text: string, y: number, size: number = 12) => {
    doc.setFontSize(size);
    const textWidth = doc.getTextWidth(text);
    doc.text(text, (pageWidth - textWidth) / 2, y);
  };

  // Helper function for right-aligned text
  const rightText = (text: string, y: number, margin: number = 15) => {
    const textWidth = doc.getTextWidth(text);
    doc.text(text, pageWidth - margin - textWidth, y);
  };

  // Add Logo
  try {
    const logoUrl = '/logo.jpg';
    doc.addImage(logoUrl, 'JPEG', 15, 10, 30, 30);
  } catch (e) {
    console.log('Logo could not be added');
  }

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(34, 139, 34); // Forest green
  doc.text('Mana Raitu Bazaar', 50, 25);
  
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.setFont('helvetica', 'normal');
  doc.text('Fresh from Farm to Your Home', 50, 32);

  yPos = 50;

  // Invoice Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(0);
  centerText('TAX INVOICE', yPos, 16);
  yPos += 15;

  // Order Info Box
  doc.setDrawColor(200);
  doc.setFillColor(248, 248, 248);
  doc.roundedRect(15, yPos, pageWidth - 30, 25, 3, 3, 'FD');
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Order ID: ${data.orderId}`, 20, yPos + 10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Date: ${data.orderDate}`, 20, yPos + 18);
  
  rightText(`Status: ${data.remainingAmount > 0 ? 'Partially Paid' : 'Paid'}`, yPos + 10, 20);
  yPos += 35;

  // Customer Details Section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(34, 139, 34);
  doc.text('Customer Details', 15, yPos);
  yPos += 8;

  doc.setDrawColor(34, 139, 34);
  doc.line(15, yPos, pageWidth - 15, yPos);
  yPos += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(0);
  
  doc.text(`Name: ${data.customerName}`, 15, yPos);
  yPos += 6;
  doc.text(`Primary Mobile: ${data.primaryMobile}`, 15, yPos);
  if (data.alternateMobile) {
    doc.text(`Alternate Mobile: ${data.alternateMobile}`, 105, yPos);
  }
  yPos += 6;
  doc.text(`Address: ${data.address}`, 15, yPos);
  yPos += 6;
  doc.text(`${data.village}, ${data.mandal}, ${data.district} - ${data.pincode}`, 15, yPos);
  
  if (data.locationLink) {
    yPos += 6;
    doc.setTextColor(0, 0, 255);
    doc.textWithLink('📍 View Location on Map', 15, yPos, { url: data.locationLink });
    doc.setTextColor(0);
  }
  yPos += 15;

  // Items Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(34, 139, 34);
  doc.text('Order Items', 15, yPos);
  yPos += 8;

  doc.setDrawColor(34, 139, 34);
  doc.line(15, yPos, pageWidth - 15, yPos);
  yPos += 5;

  // Table Header
  doc.setFillColor(34, 139, 34);
  doc.rect(15, yPos, pageWidth - 30, 8, 'F');
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255);
  doc.text('S.No', 18, yPos + 6);
  doc.text('Item Name', 35, yPos + 6);
  doc.text('Qty', 105, yPos + 6);
  doc.text('Unit', 120, yPos + 6);
  doc.text('Price', 145, yPos + 6);
  doc.text('Total', 175, yPos + 6);
  yPos += 12;

  // Table Rows
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0);
  
  data.items.forEach((item, index) => {
    const isEven = index % 2 === 0;
    if (isEven) {
      doc.setFillColor(245, 245, 245);
      doc.rect(15, yPos - 4, pageWidth - 30, 8, 'F');
    }
    
    doc.text(`${index + 1}`, 18, yPos);
    
    // Truncate long item names
    let itemName = item.name;
    if (itemName.length > 30) {
      itemName = itemName.substring(0, 27) + '...';
    }
    doc.text(itemName, 35, yPos);
    doc.text(`${item.quantity}`, 105, yPos);
    doc.text(item.unit, 120, yPos);
    doc.text(`₹${item.price.toFixed(2)}`, 145, yPos);
    doc.text(`₹${item.total.toFixed(2)}`, 175, yPos);
    yPos += 8;

    // Check if we need a new page
    if (yPos > 260) {
      doc.addPage();
      yPos = 20;
    }
  });

  yPos += 5;
  doc.setDrawColor(200);
  doc.line(15, yPos, pageWidth - 15, yPos);
  yPos += 10;

  // Summary Section
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  
  const summaryX = 130;
  doc.text('Subtotal:', summaryX, yPos);
  rightText(`₹${data.subtotal.toFixed(2)}`, yPos, 15);
  yPos += 7;

  doc.text('Delivery Fee:', summaryX, yPos);
  rightText(data.deliveryFee === 0 ? 'FREE' : `₹${data.deliveryFee.toFixed(2)}`, yPos, 15);
  yPos += 7;

  doc.setDrawColor(200);
  doc.line(summaryX, yPos, pageWidth - 15, yPos);
  yPos += 7;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Grand Total:', summaryX, yPos);
  doc.setTextColor(34, 139, 34);
  rightText(`₹${data.grandTotal.toFixed(2)}`, yPos, 15);
  yPos += 15;

  // Payment Details
  doc.setTextColor(0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(34, 139, 34);
  doc.text('Payment Details', 15, yPos);
  yPos += 8;

  doc.setDrawColor(34, 139, 34);
  doc.line(15, yPos, pageWidth - 15, yPos);
  yPos += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(0);

  doc.text(`Payment Method: ${data.paymentMethod}`, 15, yPos);
  yPos += 6;
  
  doc.text(`Amount Paid: ₹${data.paidAmount.toFixed(2)}`, 15, yPos);
  yPos += 6;

  if (data.remainingAmount > 0) {
    doc.setTextColor(255, 0, 0);
    doc.text(`Remaining (COD): ₹${data.remainingAmount.toFixed(2)}`, 15, yPos);
    doc.setTextColor(0);
    yPos += 6;
  }

  if (data.transactionId) {
    doc.text(`Transaction ID: ${data.transactionId}`, 15, yPos);
    yPos += 6;
  }

  yPos += 10;

  // Footer
  doc.setFillColor(34, 139, 34);
  doc.rect(0, 270, pageWidth, 30, 'F');
  
  doc.setTextColor(255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  centerText('Thank you for shopping with Mana Raitu Bazaar!', 280, 10);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  centerText('For any queries, contact us at: +91 9494719306', 287, 8);
  
  doc.setFontSize(7);
  centerText('This is a computer-generated invoice.', 293, 7);

  // Save the PDF
  const fileName = `ManaRaituBazaar_Invoice_${data.orderId}.pdf`;
  doc.save(fileName);
}
