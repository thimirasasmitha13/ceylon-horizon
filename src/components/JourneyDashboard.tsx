import {
  ActivitiesBookingSection,
  BookedActivityEntry,
} from './ActivitiesBookingSection';
import { BookedCityTourEntry } from './CityToursSection';
import { CustomTourState } from './CustomTourBuilderSection';
import { ToursSubTab, ToursWorkspace } from './ToursWorkspace';
import {
  ReservedTransfer,
  TransferBookingSection,
} from './TransferBookingSection';
import { TourPackage } from '../data/sriLankaData';

export type DashboardTab = 'taxi' | 'tours' | 'activities';

export function JourneyDashboard({
  activeTab,
  activeToursSubTab,
  onChangeToursSubTab,
  hasMapsKey,
  reservedTransfer,
  onReserveTransfer,
  onBookTransferOnline,
  selectedPackageId,
  onSelectPackage,
  onCustomizePackage,
  customTourState,
  onChangeTourState,
  onLockTourIntoBooking,
  bookedActivities,
  onToggleActivityReservation,
  onBookActivityOnline,
  bookedCityTours,
  onToggleCityTour,
  onBookCityTourOnline,
}: {
  activeTab: DashboardTab;
  activeToursSubTab: ToursSubTab;
  onChangeToursSubTab: (sub: ToursSubTab) => void;
  hasMapsKey: boolean;
  reservedTransfer: ReservedTransfer | null;
  onReserveTransfer: (transfer: ReservedTransfer) => void;
  onBookTransferOnline?: (transfer: ReservedTransfer) => void;
  selectedPackageId: string;
  onSelectPackage: (pkg: TourPackage) => void;
  onCustomizePackage: (pkg: TourPackage) => void;
  customTourState: CustomTourState;
  onChangeTourState: (next: CustomTourState) => void;
  onLockTourIntoBooking: () => void;
  bookedActivities: BookedActivityEntry[];
  onToggleActivityReservation: (entry: BookedActivityEntry) => void;
  onBookActivityOnline?: (entry: BookedActivityEntry) => void;
  bookedCityTours: BookedCityTourEntry[];
  onToggleCityTour: (entry: BookedCityTourEntry) => void;
  onBookCityTourOnline?: (entry: BookedCityTourEntry) => void;
}) {
  return (
    <div id="dashboard">
      {activeTab === 'taxi' && (
        <TransferBookingSection
          hasMapsKey={hasMapsKey}
          reservedTransfer={reservedTransfer}
          onReserveTransfer={onReserveTransfer}
          onBookTransferOnline={onBookTransferOnline}
        />
      )}

      {activeTab === 'tours' && (
        <ToursWorkspace
          activeSubTab={activeToursSubTab}
          onChangeSubTab={onChangeToursSubTab}
          hasMapsKey={hasMapsKey}
          selectedPackageId={selectedPackageId}
          onSelectPackage={onSelectPackage}
          onCustomizePackage={onCustomizePackage}
          tourState={customTourState}
          onChangeTourState={onChangeTourState}
          selectedActivityIds={bookedActivities.map((a) => a.activityId)}
          onLockTourIntoBooking={onLockTourIntoBooking}
          bookedCityTours={bookedCityTours}
          onToggleCityTour={onToggleCityTour}
          onBookCityTourOnline={onBookCityTourOnline}
        />
      )}

      {activeTab === 'activities' && (
        <ActivitiesBookingSection
          bookedActivities={bookedActivities}
          onToggleActivityReservation={onToggleActivityReservation}
          onBookActivityOnline={onBookActivityOnline}
        />
      )}
    </div>
  );
}
