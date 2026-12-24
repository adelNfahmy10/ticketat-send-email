const nodemailer = require("nodemailer");

const TICKETAT_LOGO =
  "https://res.cloudinary.com/ticketat/image/upload/v1782899628/logo-1_tkuiis.png";

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });

const normalize = (value = "") => String(value).trim().toLowerCase();

const isValidImageUrl = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    return false;
  }

  try {
    const url = new URL(value);

    return url.protocol === "https:" && url.hostname === "res.cloudinary.com";
  } catch {
    return false;
  }
};

const getEventTypeLabel = (eventType = "") => {
  const type = normalize(eventType);

  const labels = {
    funday: "Funday",
    graduations: "Graduations",
    tour: "Tour",
  };

  return labels[type] || eventType || "Event";
};

const getFundayPackageDetails = (packageName = "") => {
  const name = normalize(packageName);

  const packages = {
    "full package": {
      name: "Full Package",
      description: "Includes event admission and hoodie.",
      descriptionAr: "يشمل دخول الفعالية والهودي.",
      includesTicket: true,
      includesHoodie: true,
    },

    "ticket without hoddie": {
      name: "Ticket Without Hoddie",
      description: "Includes event admission without a hoodie.",
      descriptionAr: "يشمل دخول الفعالية بدون هودي.",
      includesTicket: true,
      includesHoodie: false,
    },

    "hoodie only": {
      name: "Hoodie Only",
      description: "Includes a hoodie only. Event admission is not included.",
      descriptionAr: "يشمل الهودي فقط ولا يشمل دخول الفعالية.",
      includesTicket: false,
      includesHoodie: true,
    },
  };

  return packages[name] || null;
};

module.exports = async (req, res) => {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  try {
    const {
      to,
      userName,
      eventName,
      eventType,
      partnerLogo,
      department,
      packageName,
      packageDesc,
      packageDescription,
      hoodieSize,
      includesTicket,
      includesHoodie,
    } = req.body || {};

    // VALIDATION
    if (
      typeof to !== "string" ||
      !to.trim() ||
      typeof userName !== "string" ||
      !userName.trim() ||
      typeof eventName !== "string" ||
      !eventName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Email, user name and event name are required.",
      });
    }

    // SAFE VALUES
    const safeName = escapeHtml(userName.trim());
    const safeEventName = escapeHtml(eventName.trim());

    const safePartnerLogo = isValidImageUrl(partnerLogo)
      ? escapeHtml(partnerLogo.trim())
      : "";

    const safeEventType = escapeHtml(getEventTypeLabel(eventType));

    const safeDepartment = escapeHtml(String(department || "").trim());

    const safePackageName = escapeHtml(String(packageName || "").trim());

    const safePackageDescription = escapeHtml(
      String(packageDesc || packageDescription || "").trim(),
    );

    const safeHoodieSize = escapeHtml(String(hoodieSize || "").trim());

    const accentColor = "#168b63";
    const currentYear = new Date().getFullYear();

    // EVENT CONDITIONS
    const normalizedEventType = normalize(eventType);
    const isFunday = normalizedEventType === "funday";
    const isGraduation = normalizedEventType === "graduations";

    // PACKAGE DETAILS
    const fundayDetails = isFunday
      ? getFundayPackageDetails(packageName)
      : null;

    const finalIncludesTicket =
      typeof includesTicket === "boolean"
        ? includesTicket
        : fundayDetails?.includesTicket;

    const finalIncludesHoodie =
      typeof includesHoodie === "boolean"
        ? includesHoodie
        : fundayDetails?.includesHoodie;

    // FUNDAY PACKAGE CONTENTS
    const fundayContents = isFunday
      ? `
        <div style="
          margin-top:18px;
          padding-top:16px;
          border-top:1px solid #e5eaf3;
        ">
          <p style="
            margin:0 0 12px;
            color:#263448;
            font-size:13px;
            font-weight:700;
          ">
            Package Includes
          </p>

          ${
            typeof finalIncludesTicket === "boolean"
              ? `
                <div style="
                  margin-bottom:9px;
                  color:#566276;
                  font-size:13px;
                  line-height:1.8;
                ">
                  <span style="
                    color:${finalIncludesTicket ? "#168b63" : "#9aa3b2"};
                    font-weight:700;
                  ">
                    ${finalIncludesTicket ? "&#10003;" : "&#10005;"}
                  </span>
                  &nbsp;
                  Event Admission:
                  <strong>
                    ${finalIncludesTicket ? "Included" : "Not Included"}
                  </strong>
                </div>
              `
              : ""
          }

          ${
            typeof finalIncludesHoodie === "boolean"
              ? `
                <div style="
                  margin-bottom:9px;
                  color:#566276;
                  font-size:13px;
                  line-height:1.8;
                ">
                  <span style="
                    color:${finalIncludesHoodie ? "#168b63" : "#9aa3b2"};
                    font-weight:700;
                  ">
                    ${finalIncludesHoodie ? "&#10003;" : "&#10005;"}
                  </span>
                  &nbsp;
                  Hoodie:
                  <strong>
                    ${finalIncludesHoodie ? "Included" : "Not Included"}
                  </strong>
                </div>
              `
              : ""
          }

          ${
            safeHoodieSize && finalIncludesHoodie
              ? `
                <div style="
                  margin-top:12px;
                  padding:12px;
                  background-color:#ffffff;
                  border:1px solid #e5eaf3;
                  border-radius:7px;
                  color:#566276;
                  font-size:13px;
                ">
                  Hoodie Size:
                  <strong style="color:#202938;">
                    ${safeHoodieSize}
                  </strong>
                </div>
              `
              : ""
          }
        </div>
      `
      : "";

    const fundayContentsAr = isFunday
      ? `
        <div style="
          margin-top:18px;
          padding-top:16px;
          border-top:1px solid #e5eaf3;
        ">
          <p style="
            margin:0 0 12px;
            color:#263448;
            font-size:14px;
            font-weight:700;
          ">
            محتويات الباكدج
          </p>

          ${
            typeof finalIncludesTicket === "boolean"
              ? `
                <p style="
                  margin:0 0 9px;
                  color:#566276;
                  font-size:13px;
                  line-height:2;
                ">
                  <span style="
                    color:${finalIncludesTicket ? "#168b63" : "#9aa3b2"};
                    font-weight:700;
                  ">
                    ${finalIncludesTicket ? "&#10003;" : "&#10005;"}
                  </span>
                  دخول الفعالية:
                  <strong>
                    ${finalIncludesTicket ? "يشمل" : "لا يشمل"}
                  </strong>
                </p>
              `
              : ""
          }

          ${
            typeof finalIncludesHoodie === "boolean"
              ? `
                <p style="
                  margin:0 0 9px;
                  color:#566276;
                  font-size:13px;
                  line-height:2;
                ">
                  <span style="
                    color:${finalIncludesHoodie ? "#168b63" : "#9aa3b2"};
                    font-weight:700;
                  ">
                    ${finalIncludesHoodie ? "&#10003;" : "&#10005;"}
                  </span>
                  الهودي:
                  <strong>
                    ${finalIncludesHoodie ? "يشمل" : "لا يشمل"}
                  </strong>
                </p>
              `
              : ""
          }

          ${
            safeHoodieSize && finalIncludesHoodie
              ? `
                <div style="
                  margin-top:12px;
                  padding:12px;
                  background-color:#ffffff;
                  border:1px solid #e5eaf3;
                  border-radius:7px;
                  color:#566276;
                  font-size:13px;
                ">
                  مقاس الهودي:
                  <strong style="color:#202938;">
                    ${safeHoodieSize}
                  </strong>
                </div>
              `
              : ""
          }
        </div>
      `
      : "";

    // EVENT INFORMATION
    const eventTypeSection = eventType
      ? `
        <div style="
          margin-top:14px;
          color:#566276;
          font-size:13px;
          line-height:1.8;
        ">
          Event Type:
          <strong style="color:#202938;">
            ${safeEventType}
          </strong>
        </div>
      `
      : "";

    const departmentSection =
      isGraduation && safeDepartment
        ? `
          <div style="
            margin-top:12px;
            color:#566276;
            font-size:13px;
            line-height:1.8;
          ">
            Department:
            <strong style="color:#202938;">
              ${safeDepartment}
            </strong>
          </div>
        `
        : "";

    const packageSection = safePackageName
      ? `
        <div style="
          margin-top:16px;
          padding-top:15px;
          border-top:1px solid #e5eaf3;
        ">
          <p style="
            margin:0 0 8px;
            color:#7b8798;
            font-size:10px;
            font-weight:700;
            letter-spacing:0.8px;
          ">
            SELECTED PACKAGE
          </p>

          <p style="
            margin:0;
            color:#168b63;
            font-size:16px;
            font-weight:700;
            line-height:1.6;
          ">
            ${safePackageName}
          </p>

          ${
            safePackageDescription
              ? `
                <p style="
                  margin:7px 0 0;
                  color:#68758a;
                  font-size:13px;
                  line-height:1.8;
                ">
                  ${safePackageDescription}
                </p>
              `
              : ""
          }

          ${fundayContents}
        </div>
      `
      : "";

    const packageSectionAr = safePackageName
      ? `
        <div style="
          margin-top:16px;
          padding-top:15px;
          border-top:1px solid #e5eaf3;
        ">
          <p style="
            margin:0 0 8px;
            color:#7b8798;
            font-size:11px;
            font-weight:700;
          ">
            الباكدج المختارة
          </p>

          <p style="
            margin:0;
            color:#168b63;
            font-size:16px;
            font-weight:700;
            line-height:1.8;
          ">
            ${safePackageName}
          </p>

          ${
            safePackageDescription
              ? `
                <p style="
                  margin:7px 0 0;
                  color:#68758a;
                  font-size:13px;
                  line-height:2;
                ">
                  ${safePackageDescription}
                </p>
              `
              : ""
          }

          ${fundayContentsAr}
        </div>
      `
      : "";

    // QR MESSAGE
    const qrEligible = !isFunday || finalIncludesTicket === true;

    const nextStepsEn = qrEligible
      ? `
        Your event ticket and QR code, if applicable,
        will be sent in a separate email.
        Please check your inbox and Spam or Junk folder.
      `
      : `
        Your selected package does not include event admission.
        No event ticket or QR code is associated with this package.
      `;

    const nextStepsAr = qrEligible
      ? `
        سيتم إرسال تذكرة الفعالية ورمز QR، في حال انطباق ذلك،
        في رسالة بريد إلكتروني منفصلة. يُرجى متابعة صندوق الوارد
        ومجلد الرسائل غير المرغوب فيها.
      `
      : `
        الباكدج المختارة لا تشمل دخول الفعالية،
        ولذلك لا توجد تذكرة أو رمز QR مرتبط بهذا الحجز.
      `;

    const subject =
      "Ticketat - Booking & Payment Confirmed | تأكيد الدفع والحجز";

    // EMAIL TRANSPORT
    const transport = nodemailer.createTransport({
      host: "smtp-relay.brevo.com",
      port: 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    // EMAIL HTML
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />

  <title>Booking Confirmed | Ticketat</title>

  <style>
    * { box-sizing: border-box; }

    body {
      margin: 0;
      padding: 0;
      background-color: #f2f4f8;
      font-family: Arial, Helvetica, sans-serif;
      color: #202938;
      -webkit-text-size-adjust: 100%;
      -ms-text-size-adjust: 100%;
    }

    table {
      border-collapse: collapse;
      border-spacing: 0;
    }

    img {
      display: block;
      border: 0;
      outline: none;
      text-decoration: none;
    }

    .email-wrapper {
      width: 100%;
      padding: 24px 12px;
    }

    .email-container {
      width: 100%;
      max-width: 620px;
      margin: 0 auto;
      border: 1px solid #e7ebf2;
      border-radius: 14px;
      overflow: hidden;
    }

    .brand-header {
      padding: 26px 12px;
      border-bottom: 1px solid #edf0f5;
      text-align: center;
    }

    .brand-table {
      width: auto;
      max-width: 100%;
      margin: 0 auto;
    }

    .brand-cell {
      background-color: #080a0f;
      border-radius: 12px;
      padding: 12px;
      text-align: center;
      vertical-align: middle;
    }

    .brand-logo {
      display: block;
      width: 150px;
      max-width: 150px;
      height: 68px;
      margin: 0 auto;
      object-fit: contain;
    }

    .brand-spacer {
      width: 20px;
      min-width: 20px;
      font-size: 0;
      line-height: 0;
    }

    .brand-divider {
      width: 1px;
      min-width: 1px;
      height: 44px;
      background-color: #e4e8ef;
    }

    .email-content {
      padding: 30px 28px;
    }

    .email-title {
      margin: 18px 0 8px;
      color: #173b30;
      font-size: 26px;
      line-height: 1.35;
      font-weight: 700;
      text-align: center;
    }

    .email-subtitle {
      margin: 0;
      color: #68758a;
      font-size: 15px;
      line-height: 1.9;
      text-align: center;
      direction: rtl;
    }

    .message-text {
      margin: 0;
      color: #566276;
      font-size: 14px;
      line-height: 1.9;
      overflow-wrap: anywhere;
      word-wrap: break-word;
    }

    .event-card {
      margin: 24px 0 18px;
      padding: 20px;
      background-color: #f6f8fc;
      border: 1px solid #e5eaf3;
      border-radius: 10px;
      overflow-wrap: anywhere;
      word-wrap: break-word;
    }

    .status-card {
      margin: 22px 0;
      padding: 20px;
      background-color: #effaf5;
      border: 1px solid #cdebdc;
      border-left: 4px solid #168b63;
      border-radius: 10px;
    }

    .section-title {
      margin: 26px 0 10px;
      color: #202938;
      font-size: 18px;
      line-height: 1.5;
      font-weight: 700;
    }

    .arabic-section {
      direction: rtl;
      text-align: right;
      font-family: Arial, Tahoma, sans-serif;
    }

    .email-divider {
      height: 1px;
      margin: 28px 0;
      background-color: #e9edf3;
      font-size: 0;
      line-height: 0;
    }

    .thank-you {
      margin-top: 28px;
      padding: 22px 18px;
      background-color: #f1faf5;
      border: 1px solid #dcefe4;
      border-radius: 10px;
      text-align: center;
    }

    .email-footer {
      padding: 24px 18px;
      background-color: #f8f9fc;
      border-top: 1px solid #e9edf3;
      text-align: center;
    }

    @media only screen and (max-width: 480px) {
      .email-wrapper {
        padding: 8px 5px !important;
      }

      .email-container {
        border-radius: 10px !important;
      }

      .brand-header {
        padding: 20px 6px !important;
      }

      .brand-cell {
        padding: 8px !important;
      }

      .brand-logo {
        width: 125px !important;
        max-width: 125px !important;
        height: 58px !important;
      }

      .brand-spacer {
        width: 12px !important;
        min-width: 12px !important;
      }

      .brand-divider {
        height: 34px !important;
      }

      .email-content {
        padding: 24px 17px !important;
      }

      .email-title {
        margin-top: 16px !important;
        font-size: 23px !important;
      }

      .email-subtitle {
        font-size: 14px !important;
      }

      .message-text {
        font-size: 14px !important;
      }

      .event-card {
        margin: 18px 0 14px !important;
        padding: 16px !important;
      }

      .event-name {
        font-size: 18px !important;
      }

      .status-card {
        margin: 18px 0 !important;
        padding: 16px !important;
      }

      .section-title {
        margin-top: 23px !important;
        font-size: 17px !important;
      }

      .email-divider {
        margin: 24px 0 !important;
      }

      .thank-you {
        margin-top: 22px !important;
        padding: 18px 12px !important;
      }

      .email-footer {
        padding: 20px 12px !important;
      }
    }

    @media only screen and (max-width: 360px) {
      .brand-cell {
        padding: 6px !important;
      }

      .brand-logo {
        width: 105px !important;
        max-width: 105px !important;
        height: 52px !important;
      }

      .brand-spacer {
        width: 8px !important;
        min-width: 8px !important;
      }

      .email-content {
        padding: 21px 14px !important;
      }
    }
  </style>
</head>

<body style="margin:0;padding:0;background-color:#f2f4f8;">

  <!-- PREVIEW TEXT -->
  <div style="
    display:none;
    max-height:0;
    overflow:hidden;
    opacity:0;
    color:transparent;
    mso-hide:all;
  ">
    Your booking and payment for ${safeEventName} have been confirmed successfully.
  </div>

  <div class="email-wrapper" style="width:100%;padding:24px 12px;">

    <div class="email-container" style="
      width:100%;
      max-width:620px;
      margin:0 auto;
      background-color:#ffffff;
      border:1px solid #e7ebf2;
      border-radius:14px;
      overflow:hidden;
    ">

      <!-- BRAND HEADER -->
      <div class="brand-header" style="
        padding:26px 12px;
        border-bottom:1px solid #edf0f5;
        background-color:#ffffff;
        text-align:center;
      ">

        <table
          role="presentation"
          class="brand-table"
          align="center"
          cellpadding="0"
          cellspacing="0"
          border="0"
          style="margin:0 auto;"
        >
          <tr>
            <td
              class="brand-cell"
              align="center"
              valign="middle"
              bgcolor="#080a0f"
              style="
                background-color:#080a0f;
                border-radius:12px;
                padding:12px;
                text-align:center;
              "
            >
              <img
                class="brand-logo"
                src="${TICKETAT_LOGO}"
                alt="Ticketat"
                width="150"
                height="68"
                style="
                  display:block;
                  width:150px;
                  height:68px;
                  max-width:150px;
                  border:0;
                  margin:0 auto;
                  object-fit:contain;
                "
              />
            </td>

            ${
              safePartnerLogo
                ? `
                  <td class="brand-spacer" width="20"
                    style="width:20px;min-width:20px;font-size:0;line-height:0;">
                    &nbsp;
                  </td>

                  <td class="brand-divider" width="1" bgcolor="#e4e8ef"
                    style="width:1px;min-width:1px;height:44px;background-color:#e4e8ef;font-size:0;line-height:0;">
                    &nbsp;
                  </td>

                  <td class="brand-spacer" width="20"
                    style="width:20px;min-width:20px;font-size:0;line-height:0;">
                    &nbsp;
                  </td>

                  <td class="brand-cell" align="center" valign="middle"
                    bgcolor="#080a0f"
                    style="background-color:#080a0f;border-radius:12px;padding:12px;text-align:center;">
                    <img
                      class="brand-logo"
                      src="${safePartnerLogo}"
                      alt="Event Partner"
                      width="150"
                      height="68"
                      style="display:block;width:150px;height:68px;max-width:150px;border:0;margin:0 auto;object-fit:contain;"
                    />
                  </td>
                `
                : ""
            }
          </tr>
        </table>
      </div>

      <!-- MAIN CONTENT -->
      <div class="email-content" style="padding:30px 28px;">

        <!-- TITLE -->
        <div style="text-align:center;">

          <span style="
            display:inline-block;
            padding:7px 13px;
            background-color:#eaf8f0;
            border:1px solid #cdebdc;
            border-radius:30px;
            color:#14764f;
            font-size:10px;
            font-weight:700;
            letter-spacing:0.8px;
          ">
            BOOKING CONFIRMED
          </span>

          <h1 class="email-title" style="
            margin:18px 0 8px;
            color:#173b30;
            font-size:26px;
            line-height:1.35;
            font-weight:700;
            text-align:center;
          ">
            Booking &amp; Payment Confirmed
          </h1>

          <p class="email-subtitle" dir="rtl" style="
            margin:0;
            color:#68758a;
            font-size:15px;
            line-height:1.9;
            text-align:center;
          ">
            تم تأكيد الحجز والدفع بنجاح
          </p>

          <div style="
            width:42px;
            height:3px;
            margin:20px auto 0;
            background-color:${accentColor};
            border-radius:3px;
            font-size:0;
            line-height:0;
          ">&nbsp;</div>

        </div>

        <!-- ENGLISH GREETING -->
        <div style="margin-top:28px;">

          <p style="
            margin:0 0 10px;
            color:#202938;
            font-size:15px;
            line-height:1.8;
          ">
            Hello <strong>${safeName}</strong>,
          </p>

          <p class="message-text">
            Thank you for choosing Ticketat. We're pleased to confirm
            that your booking has been successfully confirmed and your
            payment has been received.

            Your booking details are provided below. Please review
            your selected package and event information carefully.
          </p>

        </div>

        <!-- BOOKING STATUS -->
        <div class="status-card" style="
          margin:22px 0;
          padding:20px;
          background-color:#effaf5;
          border:1px solid #cdebdc;
          border-left:4px solid ${accentColor};
          border-radius:10px;
        ">

          <p style="
            margin:0 0 9px;
            color:#14764f;
            font-size:16px;
            font-weight:700;
            line-height:1.6;
          ">
            <span style="font-size:18px;">&#10003;</span>
            Payment Completed Successfully
          </p>

          <p class="message-text" style="color:#456b59;font-size:13px;">
            Your payment has been received and your booking is confirmed.
            You're all set!
          </p>

        </div>

        <!-- EVENT DETAILS -->
        <div class="event-card" style="
          margin:24px 0 18px;
          padding:20px;
          background-color:#f6f8fc;
          border:1px solid #e5eaf3;
          border-radius:10px;
          overflow-wrap:anywhere;
          word-wrap:break-word;
        ">

          <p style="
            margin:0 0 9px;
            color:#7b8798;
            font-size:10px;
            font-weight:700;
            letter-spacing:1px;
          ">
            EVENT DETAILS
          </p>

          <p class="event-name" style="
            margin:0;
            color:#1e3a67;
            font-size:20px;
            font-weight:700;
            line-height:1.55;
            overflow-wrap:anywhere;
            word-wrap:break-word;
          ">
            ${safeEventName}
          </p>

          ${eventTypeSection}
          ${departmentSection}
          ${packageSection}

          <div style="
            height:1px;
            margin:16px 0;
            background-color:#e5eaf3;
            font-size:0;
            line-height:0;
          ">&nbsp;</div>

          <p dir="rtl" style="
            margin:0;
            color:#7b8798;
            font-size:13px;
            line-height:1.8;
          ">
            تفاصيل الفعالية والحجز
          </p>

        </div>

        <!-- NEXT STEPS -->
        <h2 class="section-title">
          What's Next?
        </h2>

        <p class="message-text">
          ${nextStepsEn}
        </p>

        <div class="email-divider">&nbsp;</div>

        <!-- ARABIC CONTENT -->
        <div class="arabic-section" dir="rtl">

          <p style="
            margin:0 0 10px;
            color:#202938;
            font-size:15px;
            line-height:1.9;
          ">
            أهلًا <strong>${safeName}</strong>،
          </p>

          <p class="message-text">
            شكرًا لاختيارك Ticketat. يسعدنا تأكيد نجاح حجزك واستلام
            المبلغ المطلوب بنجاح.

            ستجد أدناه تفاصيل الفعالية والباكدج التي قمت باختيارها.
            يُرجى مراجعة بيانات الحجز والتأكد من صحتها.
          </p>

          <!-- ARABIC CONFIRMATION -->
          <div class="status-card" style="
            margin:22px 0;
            padding:18px;
            background-color:#effaf5;
            border:1px solid #cdebdc;
            border-right:4px solid ${accentColor};
            border-radius:10px;
          ">

            <p style="
              margin:0 0 9px;
              color:#14764f;
              font-size:15px;
              font-weight:700;
              line-height:1.8;
            ">
              <span style="font-size:18px;">&#10003;</span>
              تم تأكيد الحجز والدفع
            </p>

            <p style="
              margin:0;
              color:#456b59;
              font-size:13px;
              line-height:2;
            ">
              تم استلام المبلغ المطلوب وتأكيد حجزك بنجاح.
              نتمنى لك وقتًا ممتعًا وتجربة رائعة.
            </p>

          </div>

          <!-- ARABIC EVENT DETAILS -->
          <div class="event-card" style="
            margin:24px 0 18px;
            padding:20px;
            background-color:#f6f8fc;
            border:1px solid #e5eaf3;
            border-radius:10px;
            overflow-wrap:anywhere;
            word-wrap:break-word;
          ">

            <p style="
              margin:0 0 9px;
              color:#7b8798;
              font-size:11px;
              font-weight:700;
            ">
              تفاصيل الفعالية
            </p>

            <p style="
              margin:0;
              color:#1e3a67;
              font-size:18px;
              font-weight:700;
              line-height:1.8;
            ">
              ${safeEventName}
            </p>

            ${
              eventType
                ? `
                  <p style="
                    margin:12px 0 0;
                    color:#566276;
                    font-size:13px;
                    line-height:1.9;
                  ">
                    نوع الفعالية:
                    <strong>${safeEventType}</strong>
                  </p>
                `
                : ""
            }

            ${
              isGraduation && safeDepartment
                ? `
                  <p style="
                    margin:10px 0 0;
                    color:#566276;
                    font-size:13px;
                    line-height:1.9;
                  ">
                    القسم:
                    <strong>${safeDepartment}</strong>
                  </p>
                `
                : ""
            }

            ${packageSectionAr}

          </div>

          <h2 class="section-title">
            الخطوة التالية
          </h2>

          <p class="message-text">
            ${nextStepsAr}
          </p>

        </div>

        <!-- THANK YOU -->
        <div class="thank-you" style="
          margin-top:28px;
          padding:22px 18px;
          background-color:#f1faf5;
          border:1px solid #dcefe4;
          border-radius:10px;
          text-align:center;
        ">

          <p style="
            margin:0 0 8px;
            color:#173b30;
            font-size:15px;
            font-weight:700;
            line-height:1.8;
          ">
            Thank You for Choosing Ticketat
          </p>

          <p style="
            margin:0;
            color:#65738a;
            font-size:13px;
            line-height:1.9;
            direction:rtl;
          ">
            شكرًا لثقتك في Ticketat، ونتمنى لك تجربة رائعة!
          </p>

        </div>

      </div>

      <!-- FOOTER -->
      <div class="email-footer" style="
        padding:24px 18px;
        background-color:#f8f9fc;
        border-top:1px solid #e9edf3;
        text-align:center;
      ">

        <p style="
          margin:0 0 7px;
          color:#7b8494;
          font-size:11px;
          line-height:1.8;
        ">
          This is an automated email. Please do not reply directly.
        </p>

        <p dir="rtl" style="
          margin:0;
          color:#7b8494;
          font-size:11px;
          line-height:1.9;
        ">
          هذه رسالة تلقائية، يُرجى عدم الرد عليها مباشرةً.
        </p>

        <p style="
          margin:15px 0 5px;
          color:${accentColor};
          font-size:13px;
          font-weight:700;
        ">
          Ticketat.eg
        </p>

        <p style="
          margin:0;
          color:#9aa3b2;
          font-size:10px;
          line-height:1.7;
        ">
          &copy; ${currentYear} Ticketat. All rights reserved.
        </p>

      </div>

    </div>

  </div>

</body>
</html>
`;

    // SEND EMAIL
    await transport.sendMail({
      from: '"Ticketat.eg" <anfahmy92@gmail.com>',
      to: to.trim(),
      subject,
      html,
    });

    return res.status(200).json({
      success: true,
      message: "Booking confirmation email sent successfully.",
    });
  } catch (error) {
    console.error("Email sending error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send email.",
    });
  }
};
