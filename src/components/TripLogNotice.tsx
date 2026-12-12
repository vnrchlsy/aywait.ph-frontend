/** Legal notice shown directly above the reports on a plate page. */
export default function TripLogNotice() {
  return (
    <section aria-labelledby="trip-log-notice" className="border-[3px] border-line bg-soft p-3 text-sm text-ink">
      <h2 id="trip-log-notice" className="font-mono text-xs font-bold uppercase tracking-wide">
        Community Trip Log Notice
      </h2>
      <p className="mt-1">
        Entries below reflect unverified commuter feedback tied to a vehicle plate number, not adjudicated legal or
        administrative findings. Vehicle ownership or assigned drivers may change over time. Always exercise personal
        judgment and report urgent safety concerns directly to Grab, Angkas, Move It, JoyRide, Green GSM, the
        LTFRB, or the PNP. Reports older than 18 months are not shown.
      </p>
    </section>
  )
}
