import { SHOP } from '@/lib/site';
import { InPageLink } from './in-page-link';
import { Slip } from './slip';

export function AboutSlip({ takeFocus, onClose }: { takeFocus: boolean; onClose(): void }) {
  return (
    <Slip
      title="About the shop"
      takeFocus={takeFocus}
      actions={
        <InPageLink className="go" href="/" act={onClose}>
          Back to the table
        </InPageLink>
      }
    >
      <p>
        <strong>This is a demo shop.</strong> You choose a plate, pour as much syrup as you like, and the
        order says exactly what you poured. Nothing is sent to a kitchen and nothing is charged.
      </p>
      <h2>Our story</h2>
      {SHOP.story.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      <h2>Our chef</h2>
      <p>{SHOP.chef}</p>
      <h2>Find us</h2>
      <address>
        {SHOP.address.map((part) => (
          <span key={part}>{part}</span>
        ))}
        <a className="link" href={SHOP.phone.href}>
          {SHOP.phone.label}
        </a>
        <a className="link" href={SHOP.mapUrl} target="_blank" rel="noopener noreferrer">
          Open the map
        </a>
      </address>
    </Slip>
  );
}
