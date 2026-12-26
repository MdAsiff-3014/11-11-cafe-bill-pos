// src/components/thermalPrinter.js

let savedPort = null;

// ESC/POS Hardware Commands for ATPOS AT-301 (80mm)
const ESC = 0x1b;
const GS = 0x1d;

const CMD = {
  INIT: [ESC, 0x40], // Initialize printer
  ALIGN_LEFT: [ESC, 0x61, 0x00],
  ALIGN_CENTER: [ESC, 0x61, 0x01],
  ALIGN_RIGHT: [ESC, 0x61, 0x02],
  BOLD_ON: [ESC, 0x45, 0x01],
  BOLD_OFF: [ESC, 0x45, 0x00],
  DOUBLE_SIZE: [GS, 0x21, 0x11], // Big Heading (16-18px equivalent)
  NORMAL_SIZE: [GS, 0x21, 0x00],
  FEED_5_LINES: [ESC, 0x64, 0x05], // Feed 5 lines so cutter clears text cleanly
  AUTO_CUT_FEED: [GS, 0x56, 0x42, 0x00], // Feed & Cut (GS V B 0)
  AUTO_CUT_FULL: [GS, 0x56, 0x00], // Standard Full Cut fallback (GS V 0)
};

// 80mm paper = 48 characters per line in standard Font A
const LINE_WIDTH = 48;

export function isMobileOrTablet() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return (
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
    (navigator.maxTouchPoints > 1 && !("serial" in navigator))
  );
}

function padRight(text, length) {
  const str = String(text || "");
  return str.length >= length
    ? str.slice(0, length)
    : str + " ".repeat(length - str.length);
}

function padLeft(text, length) {
  const str = String(text || "");
  return str.length >= length
    ? str.slice(0, length)
    : " ".repeat(length - str.length) + str;
}

function formatTwoColumn(left, right) {
  const rightStr = String(right || "");
  const maxLeft = LINE_WIDTH - rightStr.length - 1;
  const leftStr = padRight(left, maxLeft);
  return `${leftStr} ${rightStr}\n`;
}

function divider(char = "-") {
  return char.repeat(LINE_WIDTH) + "\n";
}

// Smart price extractor: handles any field name from POS state or backend
function extractItemPricing(item) {
  const qty = Number(item.quantity ?? item.qty ?? 1) || 1;

  let unitPrice = Number(
    item.price ??
      item.unitPrice ??
      item.rate ??
      item.sellingPrice ??
      item.itemPrice ??
      item.amount ??
      0
  );

  let lineTotal = Number(
    item.total ?? item.totalPrice ?? item.subtotal ?? item.lineTotal ?? 0
  );

  if (unitPrice === 0 && lineTotal > 0) {
    unitPrice = lineTotal / qty;
  }

  if (lineTotal === 0 && unitPrice > 0) {
    lineTotal = unitPrice * qty;
  }

  return { qty, unitPrice, lineTotal };
}

// Connect & remember USB printer port (Desktop / Laptop)
export async function connectThermalPrinter() {
  if (!("serial" in navigator)) {
    throw new Error("Web Serial API not supported on this device.");
  }

  if (!savedPort) {
    const ports = await navigator.serial.getPorts();
    if (ports.length > 0) {
      savedPort = ports[0];
    } else {
      savedPort = await navigator.serial.requestPort();
    }
  }

  if (!savedPort.readable || !savedPort.writable) {
    await savedPort.open({ baudRate: 9600 }); // ATPOS AT-301 standard USB serial baudrate
  }

  return savedPort;
}

// Build Customer Bill byte array + Auto Cut
function buildCustomerBillBytes(order) {
  const encoder = new TextEncoder();
  const chunks = [];

  const pushBytes = (arr) => chunks.push(new Uint8Array(arr));
  const pushText = (txt) => chunks.push(encoder.encode(txt));

  pushBytes(CMD.INIT);

  // Header
  pushBytes(CMD.ALIGN_CENTER);
  pushBytes(CMD.BOLD_ON);
  pushBytes(CMD.DOUBLE_SIZE);
  pushText("11:11 CAFE\n");
  pushBytes(CMD.NORMAL_SIZE);
  pushBytes(CMD.BOLD_OFF);
  pushText("Thank you for visiting!\n");
  pushText(divider("="));

  // Order Info
  pushBytes(CMD.ALIGN_LEFT);
  const billNo = order?.billNumber || order?.orderNumber || "01";
  const dateStr = order?.date || new Date().toLocaleString("en-IN");
  pushText(formatTwoColumn(`Bill No: #${billNo}`, dateStr));
  if (order?.tableNumber) {
    pushText(`Table: ${order.tableNumber}\n`);
  }
  pushText(divider("-"));

  // Table Header
  pushBytes(CMD.BOLD_ON);
  pushText(
    padRight("Item", 26) +
      padLeft("Qty", 5) +
      padLeft("Rate", 8) +
      padLeft("Amt", 9) +
      "\n"
  );
  pushBytes(CMD.BOLD_OFF);
  pushText(divider("-"));

  // Items
  const items = order?.items || [];
  let calculatedItemsSum = 0;

  items.forEach((item) => {
    const name = item.name || item.dishName || item.title || "Item";
    const { qty, unitPrice, lineTotal } = extractItemPricing(item);
    calculatedItemsSum += lineTotal;

    pushText(
      padRight(name, 26) +
        padLeft(qty, 5) +
        padLeft(unitPrice.toFixed(0), 8) +
        padLeft(lineTotal.toFixed(2), 9) +
        "\n"
    );
  });

  pushText(divider("-"));

  // Packing Charge if Take Home
  const packingCharge = Number(order?.packingCharge || 0);
  if (packingCharge > 0) {
    pushText(
      formatTwoColumn("Packing Charge:", `Rs.${packingCharge.toFixed(2)}`)
    );
    pushText(divider("-"));
  }

  // Total (No GST)
  const rawGrandTotal = Number(
    order?.totalAmount ?? order?.total ?? calculatedItemsSum + packingCharge
  );
  const grandTotal = rawGrandTotal.toFixed(2);

  pushBytes(CMD.BOLD_ON);
  pushBytes(CMD.DOUBLE_SIZE);
  pushText(formatTwoColumn("TOTAL:", `Rs.${grandTotal}`));
  pushBytes(CMD.NORMAL_SIZE);
  pushBytes(CMD.BOLD_OFF);

  pushText(divider("="));
  pushBytes(CMD.ALIGN_CENTER);
  pushText("Visit Again!\n");

  // Feed & Auto-Cut
  pushBytes(CMD.FEED_5_LINES);
  pushBytes(CMD.AUTO_CUT_FEED);

  return mergeUint8Arrays(chunks);
}

// Build KOT byte array + Auto Cut
function buildKOTBytes(order) {
  const encoder = new TextEncoder();
  const chunks = [];

  const pushBytes = (arr) => chunks.push(new Uint8Array(arr));
  const pushText = (txt) => chunks.push(encoder.encode(txt));

  pushBytes(CMD.INIT);
  pushBytes(CMD.ALIGN_CENTER);
  pushBytes(CMD.BOLD_ON);
  pushBytes(CMD.DOUBLE_SIZE);
  pushText("KITCHEN ORDER (KOT)\n");
  pushBytes(CMD.NORMAL_SIZE);
  pushBytes(CMD.BOLD_OFF);
  pushText(divider("-"));

  pushBytes(CMD.ALIGN_LEFT);
  const billNo = order?.billNumber || order?.orderNumber || "01";
  const timeStr = new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  pushText(formatTwoColumn(`Order: #${billNo}`, `Time: ${timeStr}`));
  if (order?.tableNumber) {
    pushBytes(CMD.BOLD_ON);
    pushText(`Table: ${order.tableNumber}\n`);
    pushBytes(CMD.BOLD_OFF);
  }
  if (order?.orderType) {
    pushText(`Type: ${order.orderType}\n`);
  }
  pushText(divider("-"));

  pushBytes(CMD.BOLD_ON);
  pushText(padRight("Dish Name", 38) + padLeft("Qty", 10) + "\n");
  pushBytes(CMD.BOLD_OFF);
  pushText(divider("-"));

  const items = order?.items || [];
  items.forEach((item) => {
    const name = item.name || item.dishName || item.title || "Item";
    const qty = Number(item.quantity ?? item.qty ?? 1) || 1;
    pushText(padRight(name, 38) + padLeft(`x${qty}`, 10) + "\n");
  });

  pushText(divider("="));

  // Feed & Auto-Cut KOT separately
  pushBytes(CMD.FEED_5_LINES);
  pushBytes(CMD.AUTO_CUT_FEED);

  return mergeUint8Arrays(chunks);
}

function mergeUint8Arrays(arrays) {
  const totalLength = arrays.reduce((acc, arr) => acc + arr.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const arr of arrays) {
    result.set(arr, offset);
    offset += arr.length;
  }
  return result;
}

function uint8ToBase64(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, sub);
  }
  return btoa(binary);
}

// 1. Desktop / Laptop: Direct USB ESC/POS Print with Hardware Auto-Cut
export async function printDualReceiptUSB(
  order,
  { printCustomer = true, printKOT = true } = {}
) {
  const port = await connectThermalPrinter();
  const writer = port.writable.getWriter();

  try {
    if (printCustomer) {
      const customerBytes = buildCustomerBillBytes(order);
      await writer.write(customerBytes);
      await new Promise((r) => setTimeout(r, 1000));
    }

    if (printKOT) {
      const kotBytes = buildKOTBytes(order);
      await writer.write(kotBytes);
    }
  } finally {
    writer.releaseLock();
  }
}

// 2. Android Mobile & Tablet: Direct RawBT Intent Print with Auto-Cut
export function printDualReceiptRawBT(
  order,
  { printCustomer = true, printKOT = true } = {}
) {
  const parts = [];

  if (printCustomer) {
    parts.push(buildCustomerBillBytes(order));
  }

  if (printKOT) {
    parts.push(buildKOTBytes(order));
  }

  const combinedBytes = mergeUint8Arrays(parts);
  const base64Payload = uint8ToBase64(combinedBytes);

  const isAndroid = /Android/i.test(navigator.userAgent || "");

  if (isAndroid) {
    // Android Chrome reliable Intent URI for RawBT
    window.location.href = `intent:base64,${base64Payload}#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;`;
  } else {
    window.location.href = `rawbt:base64,${base64Payload}`;
  }
}