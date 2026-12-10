import { APP_BY_ID } from '../data/apps';

interface AppPickupProps {
  appId: string;
}

const AppPickup = ({ appId }: AppPickupProps) => {
  const app = APP_BY_ID[appId];
  if (!app) return null;

  return (
    <div className="app-chip" title={app.name}>
      <img src={app.image} alt={app.name} />
    </div>
  );
};

export default AppPickup;
