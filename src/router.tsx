import { createBrowserRouter } from "react-router";
import Layout from "./components/layout";
import Login from "./auth/login";
import Dashboard from "./routes/dashboard";
import Orders from "./routes/orders";
import AllOrders from "./routes/all-orders";
import OrderTracking from "./routes/order-tracking";
import Subscribers from "./routes/subscribers";
import Subscriber from "./routes/subscriber";
import ActivityLogs from "./routes/logs";
import Settings from "./routes/settings";
import Integrations from "./routes/integrations";
import Review from "./routes/review";
import FeatureRequests from "./routes/feature-requests";
import Gql from "./routes/gql";
import Webhooks from "./routes/webhooks";
import NotificationSettings from "./routes/notification-settings";
import ProblemStores from "./routes/notification-settings/problems";
import StoreSenderSettings from "./routes/notification-settings/store-settings";
import SenderStatsPage from "./routes/notification-settings/stats";
import AppVisitors from "./routes/app-visitors";
import AppVisitorPerson from "./routes/app-visitors/person-detail";
import AppVisitorStore from "./routes/app-visitors/store-detail";
import ShopValidator from "./routes/shop-validator";
import ShopValidatorDetail from "./routes/shop-validator/detail";

// Links saved before the hash router was dropped (`/#/orders?page=2`) must still open their page.
// Runs before the router is created, because that is when it reads the URL.
if (/^#\/(?!\/)/.test(window.location.hash)) {
  window.history.replaceState(null, "", window.location.hash.slice(1));
}

export const router = createBrowserRouter([
  { path: "login", element: <Login /> },
  {
    // Authenticated shell (sidebar + topbar); children render into its <Outlet />.
    element: <Layout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "orders", element: <Orders /> },
      { path: "all-orders", element: <AllOrders /> },
      { path: "order-tracking", element: <OrderTracking /> },
      { path: "subscribers", element: <Subscribers /> },
      // The param is the store DOMAIN (list rows link with `to={store.domain}`), named honestly.
      { path: "subscribers/:domain", element: <Subscriber /> },
      { path: "activity-logs", element: <ActivityLogs /> },
      { path: "settings", element: <Settings /> },
      { path: "integrations", element: <Integrations /> },
      { path: "review", element: <Review /> },
      { path: "feature-requests", element: <FeatureRequests /> },
      { path: "gql", element: <Gql /> },
      // No sidebar entry: reached from the dashboard's "Re-register webhooks" button.
      { path: "webhooks", element: <Webhooks /> },
      // No sidebar entry: reached from the dashboard's "Notification settings" button.
      { path: "notification-settings", element: <NotificationSettings /> },
      { path: "notification-settings/problems", element: <ProblemStores /> },
      { path: "notification-settings/store", element: <StoreSenderSettings /> },
      { path: "notification-settings/stats", element: <SenderStatsPage /> },
      // No sidebar entry: reached from the dashboard's "App visitors" card.
      { path: "app-visitors", element: <AppVisitors /> },
      { path: "app-visitors/person/:appUserId", element: <AppVisitorPerson /> },
      { path: "app-visitors/store/:domain", element: <AppVisitorStore /> },
      // No sidebar entry: reached from the dashboard's "Shop validator" card.
      { path: "shop-validator", element: <ShopValidator /> },
      { path: "shop-validator/:storeId", element: <ShopValidatorDetail /> },
    ],
  },
  { path: "*", element: <>Page Not Found!</> },
]);
