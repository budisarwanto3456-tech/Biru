// The production export copies the original static landing into /index.html.
// The development route opens the same page rather than maintaining two designs.
import {redirect} from 'next/navigation';
export default function Page(){redirect('/landing/')}
