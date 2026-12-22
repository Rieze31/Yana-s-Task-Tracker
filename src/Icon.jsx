import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faListCheck, faCalendarDays, faSeedling, faChartColumn, faEllipsis,
  faBookOpen, faStopwatch, faSliders, faMagnifyingGlass, faPlus,
  faChevronRight, faDownload, faArrowLeft, faList, faTableColumns,
} from '@fortawesome/free-solid-svg-icons'

const icons = {
  daily: faListCheck, calendar: faCalendarDays, garden: faSeedling,
  report: faChartColumn, more: faEllipsis, readings: faBookOpen,
  focus: faStopwatch, settings: faSliders, search: faMagnifyingGlass,
  plus: faPlus, next: faChevronRight, download: faDownload,
  back: faArrowLeft, list: faList, board: faTableColumns,
}
export function Icon({ name, className = '' }) {
  return <FontAwesomeIcon icon={icons[name] || faEllipsis} className={className} aria-hidden="true" fixedWidth />
}
