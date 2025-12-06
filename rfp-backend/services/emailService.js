// const Imap = require('imap');
// const { simpleParser } = require('mailparser');
// const nodemailer = require('nodemailer');

// // Email account configuration from environment
// const imapConfig = {
//   user: process.env.EMAIL_USER,
//   password: process.env.EMAIL_PASS,
//   host: process.env.EMAIL_IMAP_HOST || 'imap.gmail.com',
//   port: Number(process.env.EMAIL_IMAP_PORT) || 993,
//   tls: true
// };
// const smtpTransport = nodemailer.createTransport({
//   host: process.env.EMAIL_SMTP_HOST || 'smtp.gmail.com',
//   port: Number(process.env.EMAIL_SMTP_PORT) || 587,
//   secure: (process.env.EMAIL_SMTP_PORT === '465'), // use secure TLS if port is 465
//   auth: {
//     user: process.env.EMAIL_USER,
//     pass: process.env.EMAIL_PASS
//   }
// });

// // Send an RFP to a list of vendor email addresses
// async function sendRfpEmail(rfp, vendors) {
//   const results = [];
//   for (let vendor of vendors) {
//     const mailOptions = {
//       from: process.env.EMAIL_USER,
//       to: vendor.email,
//       subject: `RFP ${rfp.number}: ${rfp.title || 'New Request for Proposal'}`,
//       text: generateRfpEmailText(rfp, vendor.name)
//     };
//     try {
//       let info = await smtpTransport.sendMail(mailOptions);
//       results.push({ to: vendor.email, messageId: info.messageId });
//     } catch (err) {
//       console.error('Error sending email to', vendor.email, err);
//       throw err;
//     }
//   }
//   return results;
// }

// // Helper to generate the RFP email body text
// function generateRfpEmailText(rfp, vendorName) {
//   let lines = [];
//   lines.push(`Hello ${vendorName},`);
//   lines.push('');
//   lines.push(`We have a new procurement request (RFP #${rfp.number}) and invite you to submit a proposal.`);
//   lines.push(`Details:`);
//   // List each item requirement
//   if (rfp.items && rfp.items.length > 0) {
//     for (let item of rfp.items) {
//       let spec = item.specs ? ` (${item.specs})` : '';
//       lines.push(`- ${item.quantity} x ${item.name}${spec}`);
//     }
//   }
//   if (rfp.budget) {
//     const budgetStr = rfp.currency && rfp.currency.toUpperCase() !== 'USD' 
//       ? `${rfp.budget} ${rfp.currency}` 
//       : `$${rfp.budget}`;
//     lines.push(`Budget: ${budgetStr}`);
//   }
//   if (rfp.delivery_time) {
//     lines.push(`Required Delivery: ${rfp.delivery_time}`);
//   }
//   if (rfp.payment_terms) {
//     lines.push(`Payment Terms: ${rfp.payment_terms}`);
//   }
//   if (rfp.warranty) {
//     lines.push(`Warranty requirement: ${rfp.warranty}`);
//   }
//   lines.push('');
//   lines.push('Please reply to this email with your quote (pricing, delivery time, payment terms, warranty, etc.).');
//   lines.push('Thank you.');
//   lines.push('');
//   lines.push('Best regards,');
//   lines.push('Procurement Manager');
//   return lines.join('\n');
// }

// // Fetch unread vendor response emails for a given RFP number
// async function fetchResponsesForRfp(rfpNumber) {
//   return new Promise((resolve, reject) => {
//     const imap = new Imap(imapConfig);
//     const emails = [];
//     imap.once('ready', function() {
//       imap.openBox('INBOX', false, function(err, box) {
//         if (err) {
//           reject(err);
//           imap.end();
//           return;
//         }
//         const searchCriteria = ['UNSEEN', ['HEADER', 'SUBJECT', `RFP ${rfpNumber}:`]];
//         imap.search(searchCriteria, function(err, results) {
//           if (err) {
//             reject(err);
//             imap.end();
//             return;
//           }
//           if (!results || results.length === 0) {
//             imap.end();
//             return resolve([]);
//           }
//           let expected = results.length;
//           let processed = 0;
//           const f = imap.fetch(results, { bodies: '', markSeen: true });
//           f.on('message', function(msg, seqno) {
//             let buffer = '';
//             msg.on('body', function(stream) {
//               stream.on('data', function(chunk) {
//                 buffer += chunk.toString();
//               });
//             });
//             msg.once('end', function() {
//               // Parse the raw email message
//               simpleParser(buffer, (err, parsed) => {
//                 if (err) {
//                   console.error('Email parsing error:', err);
//                 } else {
//                   emails.push({
//                     from: parsed.from?.value[0]?.address || '',
//                     subject: parsed.subject || '',
//                     text: parsed.text || ''
//                   });
//                 }
//                 processed++;
//                 if (processed === expected) {
//                   // All messages processed, close connection and resolve
//                   imap.end();
//                   resolve(emails);
//                 }
//               });
//             });
//           });
//           f.once('error', function(err) {
//             console.error('IMAP fetch error:', err);
//           });
//           // Note: resolution is handled when processed === expected
//         });
//       });
//     });
//     imap.once('error', function(err) {
//       console.error('IMAP connection error:', err);
//       reject(err);
//     });
//     imap.connect();
//   });
// }

// module.exports = {
//   sendRfpEmail,
//   fetchResponsesForRfp
// };



// services/emailService.js

const Imap = require('imap');
const { simpleParser } = require('mailparser');
const nodemailer = require('nodemailer');

// ---- Helpers ---------------------------------------------------------------

function stripHtml(html) {
  if (!html) return '';
  // very lightweight HTML -> text fallback without extra deps
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .trim();
}

// ---- Config (reads from .env) ---------------------------------------------

const imapInsecure =
  String(process.env.EMAIL_IMAP_TLS_INSECURE || '').toLowerCase() === 'true';

const imapConfig = {
  user: process.env.EMAIL_USER,
  password: process.env.EMAIL_PASS,
  host: process.env.EMAIL_IMAP_HOST || 'imap.gmail.com',
  port: Number(process.env.EMAIL_IMAP_PORT) || 993,
  tls: true,
  // Allow development behind SSL-inspecting proxies if toggled on
  tlsOptions: {
    rejectUnauthorized: !imapInsecure,
    servername: process.env.EMAIL_IMAP_HOST || 'imap.gmail.com',
  },
};

const smtpTransport = nodemailer.createTransport({
  host: process.env.EMAIL_SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.EMAIL_SMTP_PORT) || 587,
  secure: (process.env.EMAIL_SMTP_PORT || '587') === '465', // TLS if port 465
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ---- Outbound: send RFP emails --------------------------------------------

async function sendRfpEmail(rfp, vendors) {
  const results = [];
  for (const vendor of vendors) {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: vendor.email,
      subject: `RFP ${rfp.number}: ${rfp.title || 'New Request for Proposal'}`,
      text: generateRfpEmailText(rfp, vendor.name),
    };

    try {
      const info = await smtpTransport.sendMail(mailOptions);
      results.push({ to: vendor.email, messageId: info.messageId });
    } catch (err) {
      console.error('Error sending email to', vendor.email, err);
      throw err;
    }
  }
  return results;
}

function generateRfpEmailText(rfp, vendorName) {
  const lines = [];
  lines.push(`Hello ${vendorName},`);
  lines.push('');
  lines.push(
    `We have a new procurement request (RFP #${rfp.number}) and invite you to submit a proposal.`
  );
  lines.push('Details:');

  if (rfp.items && rfp.items.length > 0) {
    for (const item of rfp.items) {
      const spec = item.specs ? ` (${item.specs})` : '';
      lines.push(`- ${item.quantity} x ${item.name}${spec}`);
    }
  }

  if (rfp.budget) {
    const budgetStr =
      rfp.currency && rfp.currency.toUpperCase() !== 'USD'
        ? `${rfp.budget} ${rfp.currency}`
        : `$${rfp.budget}`;
    lines.push(`Budget: ${budgetStr}`);
  }

  if (rfp.delivery_time) {
    lines.push(`Required Delivery: ${rfp.delivery_time}`);
  }
  if (rfp.payment_terms) {
    lines.push(`Payment Terms: ${rfp.payment_terms}`);
  }
  if (rfp.warranty) {
    lines.push(`Warranty requirement: ${rfp.warranty}`);
  }

  lines.push('');
  lines.push(
    'Please reply to this email with your quote (pricing, delivery time, payment terms, warranty, etc.).'
  );
  lines.push('Thank you.');
  lines.push('');
  lines.push('Best regards,');
  lines.push('Procurement Manager');

  return lines.join('\n');
}

// ---- Inbound: fetch vendor responses via IMAP ------------------------------

/**
 * Fetch unread vendor response emails for a given RFP number.
 * We search INBOX for UNSEEN mails whose SUBJECT contains: `RFP <number>:`
 * Returns: [{ from, subject, text }]
 */
async function fetchResponsesForRfp(rfpNumber) {
  return new Promise((resolve, reject) => {
    const imap = new Imap(imapConfig);
    const emails = [];

    imap.once('ready', function () {
      imap.openBox('INBOX', false, function (err) {
        if (err) {
          reject(err);
          imap.end();
          return;
        }

        const searchCriteria = ['UNSEEN', ['HEADER', 'SUBJECT', `RFP ${rfpNumber}:`]];

        imap.search(searchCriteria, function (err, results) {
          if (err) {
            reject(err);
            imap.end();
            return;
          }

          if (!results || results.length === 0) {
            imap.end();
            return resolve([]);
          }

          let expected = results.length;
          let processed = 0;

          const f = imap.fetch(results, { bodies: '', markSeen: true });

          f.on('message', function (msg) {
            let raw = '';

            msg.on('body', function (stream) {
              stream.on('data', function (chunk) {
                raw += chunk.toString();
              });
            });

            msg.once('end', function () {
              simpleParser(raw, (err, parsed) => {
                if (err) {
                  console.error('Email parsing error:', err);
                } else {
                  const from = parsed.from?.value?.[0]?.address || '';
                  const subject = parsed.subject || '';
                  // Prefer .text; if absent, fallback to stripped HTML
                  const text = parsed.text?.trim() || stripHtml(parsed.html || '');
                  emails.push({ from, subject, text });
                }

                processed++;
                if (processed === expected) {
                  imap.end();
                  resolve(emails);
                }
              });
            });
          });

          f.once('error', function (err) {
            console.error('IMAP fetch error:', err);
          });
        });
      });
    });

    imap.once('error', function (err) {
      console.error('IMAP connection error:', err);
      reject(err);
    });

    imap.connect();
  });
}

module.exports = {
  sendRfpEmail,
  fetchResponsesForRfp,
};
