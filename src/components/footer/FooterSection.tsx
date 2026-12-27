import { useMemo, useState } from 'react';
import { BUSINESS_CONFIG } from '../../config/business';
import {
  formatIndianPhoneDisplay,
  getMailtoHref,
  getSafeExternalUrl,
  getTelHref,
  getWhatsAppContactHref,
} from '../../utils/qualityReports';

interface PhoneLink {
  href: string;
  display: string;
}

export function FooterSection() {
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const address = BUSINESS_CONFIG.address.trim();
  const fssaiNumber = BUSINESS_CONFIG.fssaiLicenceNumber.trim();
  const recyclingNote = BUSINESS_CONFIG.recyclingNote.trim();
  const emailDisplay = BUSINESS_CONFIG.contact.email.trim();

  const phoneLinks = useMemo<PhoneLink[]>(() => {
    const seen = new Set<string>();
    const items: PhoneLink[] = [];

    for (const rawPhone of BUSINESS_CONFIG.contact.phones) {
      const href = getTelHref(rawPhone);
      const display = formatIndianPhoneDisplay(rawPhone);
      if (!href || !display || seen.has(href)) continue;
      seen.add(href);
      items.push({ href, display });
    }

    return items;
  }, []);

  const emailHref = useMemo(() => getMailtoHref(emailDisplay), [emailDisplay]);
  const whatsappHref = useMemo(
    () => getWhatsAppContactHref(BUSINESS_CONFIG.contact.whatsapp),
    [],
  );
  const instagramHref = useMemo(
    () => getSafeExternalUrl(BUSINESS_CONFIG.contact.instagram),
    [],
  );

  const hasSocialLinks = Boolean(whatsappHref || instagramHref);
  const hasBothSocialLinks = Boolean(whatsappHref && instagramHref);
  const hasAnyContact =
    phoneLinks.length > 0 || Boolean(emailHref) || hasSocialLinks;

  return (
    <footer className="site-footer" aria-label="ZENVIA business information">
      <div className="footer-brand-block">
        <span className="footer-brand">ZENVIA</span>
        {address && (
          <p className="footer-address">ZENVIA &bull; {address}</p>
        )}
      </div>

      {hasAnyContact && (
        <div className="footer-contact-list" aria-label="Contact ZENVIA">
          {phoneLinks.map((item) => (
            <a key={item.href} href={item.href} className="footer-pill">
              <span
                className="material-symbols-outlined footer-pill-icon"
                aria-hidden="true"
              >
                call
              </span>
              <span className="footer-pill-label">{item.display}</span>
            </a>
          ))}

          {emailHref && (
            <a href={emailHref} className="footer-pill">
              <span
                className="material-symbols-outlined footer-pill-icon"
                aria-hidden="true"
              >
                mail
              </span>
              <span className="footer-pill-label">{emailDisplay}</span>
            </a>
          )}

          {hasSocialLinks && (
            <div
              className={`footer-social-row ${
                hasBothSocialLinks ? '' : 'is-single'
              }`}
            >
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-pill footer-pill-social"
                >
                  <span
                    className="material-symbols-outlined footer-pill-icon"
                    aria-hidden="true"
                  >
                    chat
                  </span>
                  <span className="footer-pill-label">WhatsApp</span>
                </a>
              )}

              {instagramHref && (
                <a
                  href={instagramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-pill footer-pill-social"
                >
                  <span
                    className="material-symbols-outlined footer-pill-icon"
                    aria-hidden="true"
                  >
                    photo_camera
                  </span>
                  <span className="footer-pill-label">Instagram</span>
                </a>
              )}
            </div>
          )}
        </div>
      )}

      <div className="footer-legal">
        {fssaiNumber && (
          <p className="footer-fssai">FSSAI Lic. No.: {fssaiNumber}</p>
        )}

        {recyclingNote && <p className="footer-note">{recyclingNote}</p>}

        <button
          type="button"
          className="footer-privacy-btn"
          aria-expanded={privacyOpen}
          aria-controls="footer-privacy-panel"
          onClick={() => setPrivacyOpen((prev) => !prev)}
        >
          <span className="footer-privacy-btn-text">Privacy policy</span>
          <span
            className="material-symbols-outlined footer-privacy-icon"
            aria-hidden="true"
          >
            {privacyOpen ? 'expand_less' : 'expand_more'}
          </span>
        </button>

        {privacyOpen && (
          <div
            id="footer-privacy-panel"
            role="region"
            aria-label="Privacy policy"
            className="footer-privacy-panel"
          >
            <h3 className="footer-privacy-heading">How we use your details</h3>
            <ul className="footer-privacy-list">
              <li>
                <strong>Bulk order enquiries:</strong> Name/business, mobile
                number, pack quantities, delivery date, city, address, pincode,
                and notes are used only to confirm availability and coordinate
                your order.
              </li>
              <li>
                <strong>Feedback &amp; complaints:</strong> Your rating,
                comment, and (for 1&ndash;3 star reports) mobile number and batch
                code are used only to inspect batch records and follow up with
                you.
              </li>
              <li>
                <strong>Distributor enquiries:</strong> Firm name, mobile
                number, city/district, and estimated monthly volume are used only
                to discuss territory availability.
              </li>
              <li>
                <strong>No online payments or data resale:</strong> This website
                does not collect card or UPI payments, and we never sell or rent
                your contact details.
              </li>
            </ul>
            {(phoneLinks.length > 0 || emailHref) && (
              <p>
                To update or remove a submitted enquiry, reach us using the phone
                or email contact above.
              </p>
            )}
          </div>
        )}
      </div>
    </footer>
  );
}
