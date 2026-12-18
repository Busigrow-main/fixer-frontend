# Graph Report - fixer-frontend  (2026-12-18)

## Corpus Check
- 249 files · ~160,647 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 5, .css 4, .log 1)

## Summary
- 1319 nodes · 3297 edges · 61 communities (54 shown, 7 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bbf3d49f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- admin-schedule.ts
- ShopNavbar.tsx
- lucide-react
- ApplianceDetail.tsx
- SparePartsPage.tsx
- my-bookings/page.tsx
- SparePartsEnquiryForm.tsx
- LoginPageClient.tsx
- BookingForm.tsx
- react
- settlements/[id]/page.tsx
- package.json
- useAuth
- checkout/page.tsx
- ShopMaintenanceGate.tsx
- compilerOptions
- components.json
- steps
- next
- Navbar
- components/SearchBar.tsx
- dependencies
- HeroOffersCarousel.tsx
- ShopDock.tsx
- admin/layout.tsx
- ACFilterDrawer.tsx
- app/page.tsx
- app/orders/page.tsx
- ACFilterSidebar.tsx
- ACDetailDesktop.tsx
- ACDetailMobile.tsx
- admin/page.tsx
- cn
- AdminOrdersList.tsx
- offers/page.tsx
- utils.ts
- OrderDetailsClient.tsx
- part-requests/page.tsx
- ACDetailAccordion.tsx
- ACProductOverview.tsx
- app/layout.tsx
- ShopSearchDialog.tsx
- ShopPartHelpForm.tsx
- appliance-mappings/page.tsx
- feedback/page.tsx
- services.ts
- scripts
- technicians/page.tsx
- LeadFormModal.tsx
- ComingSoonPage.tsx
- cloudinary.ts
- InstallationAddon.tsx
- postcss.config.mjs
- quality-checks.sh
- ShopNavbar.tsx
- ACSpecsTable.tsx
- ops/page.tsx

## God Nodes (most connected - your core abstractions)
1. `react` - 114 edges
2. `next` - 102 edges
3. `useAuth()` - 93 edges
4. `lucide-react` - 52 edges
5. `apiFetch()` - 38 edges
6. `ShopNavbar()` - 31 edges
7. `API_URL` - 29 edges
8. `Navbar()` - 27 edges
9. `useBooking()` - 27 edges
10. `AdminSettlementDetailPage()` - 24 edges

## Surprising Connections (you probably didn't know these)
- `CustomerHistoryAppliance` --references--> `Identifier`  [EXTRACTED]
  app/types/customer-history.ts → app/types/technician.ts
- `CustomerProfile` --references--> `Identifier`  [EXTRACTED]
  app/types/customer-history.ts → app/types/technician.ts
- `BookingContextType` --references--> `PendingBookingDraft`  [EXTRACTED]
  app/context/BookingContext.tsx → app/lib/pending-booking.ts
- `AdminFeedbackPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/feedback/page.tsx → app/context/AuthContext.tsx
- `AdminOpsPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/ops/page.tsx → app/context/AuthContext.tsx

## Import Cycles
- None detected.

## Communities (61 total, 7 thin omitted)

### Community 0 - "admin-schedule.ts"
Cohesion: 0.05
Nodes (80): AddPartModal(), catalogRupees(), formatRupees(), BookingDetailPage(), EMPTY_TECHNICIANS, EMPTY_VISIT, formatVisitDate(), formatVisitTime() (+72 more)

### Community 1 - "ShopNavbar.tsx"
Cohesion: 0.06
Nodes (50): APPLIANCE_CATEGORY_IMAGES, ApplianceCategory, ApplianceCategoryCardProps, SHOP_PATHS, TRUST_POINTS, mergePages(), ShopAllProductsPage(), presentation (+42 more)

### Community 2 - "lucide-react"
Cohesion: 0.05
Nodes (53): actionTitle(), DraftDialog(), ACDescriptionSections(), ACDescriptionSectionsProps, SectionHeading(), ServiceCard(), ACDetailStickyBarProps, ACMobileImageGalleryProps (+45 more)

### Community 3 - "ApplianceDetail.tsx"
Cohesion: 0.06
Nodes (51): sanitizeProductHtml(), Accordion(), Appliance, ApplianceDetail(), formatSpecValue(), humanizeKey(), inr(), InstallOption (+43 more)

### Community 4 - "SparePartsPage.tsx"
Cohesion: 0.07
Nodes (44): ApplianceShopPage(), CATEGORIES, CATEGORY_API_TYPE, FilterOptions(), Filters, SortKey, SORTS, Category (+36 more)

### Community 5 - "my-bookings/page.tsx"
Cohesion: 0.06
Nodes (66): AdminApplianceOrderDetailPage(), AdminOrderDetail(), AdminSparePartOrderDetailPage(), openJobSheet(), openPartBill(), openRetailInvoice(), amountInWords(), convertWhole() (+58 more)

### Community 6 - "SparePartsEnquiryForm.tsx"
Cohesion: 0.12
Nodes (24): ACTechnicalDescription(), ACTechnicalDescriptionProps, hasTechnicalDescription(), LegacySpecsTables(), SectionHeading(), SpecsTable(), TechnicalSection(), TechnicalSectionProps (+16 more)

### Community 7 - "LoginPageClient.tsx"
Cohesion: 0.17
Nodes (22): GoogleSignInButton(), Props, PendingBookingConfirmDialog(), Props, isValidPhone(), normalizePhone(), BOOKING_FLOW_SOURCE, clearPendingBookingDraft() (+14 more)

### Community 8 - "BookingForm.tsx"
Cohesion: 0.11
Nodes (25): BookingForm(), BookingFormProps, Choice(), fromISO(), getServiceNow(), iconFor(), IconInput(), isSlotAvailable() (+17 more)

### Community 9 - "react"
Cohesion: 0.25
Nodes (10): getServiceImage(), dynamic, ServicesPage(), ServicesClient(), ServicesClientProps, BookRepairButton(), LazyMount(), ServiceDetail() (+2 more)

### Community 10 - "settlements/[id]/page.tsx"
Cohesion: 0.06
Nodes (80): AdminPerformanceDetailPage(), idText(), AdminPerformancePage(), emptyPage, Filters, SummaryRow(), ErrorState(), formatAmount() (+72 more)

### Community 11 - "package.json"
Cohesion: 0.10
Nodes (26): eslintConfig, devDependencies, eslint@^9, eslint-config-next@16.4.3, prettier@3.10.1, tailwindcss@^4, @tailwindcss/postcss@^4, @types/js-cookie@^3.0.6 (+18 more)

### Community 12 - "useAuth"
Cohesion: 0.11
Nodes (20): Lead, LeadsPage(), AdminLoginPage(), AdminPartHelpPage(), HelpRequest, STATUSES, ServiceablePincode, ServiceablePincodesPage() (+12 more)

### Community 13 - "checkout/page.tsx"
Cohesion: 0.36
Nodes (7): Cart, CheckoutPage(), Contact, Field(), money(), Quote, Row()

### Community 14 - "ShopMaintenanceGate.tsx"
Cohesion: 0.24
Nodes (8): CartLayout(), CheckoutLayout(), ShopMaintenanceGate(), ShopMaintenanceScreen(), getShopStatus(), ShopStatus, OrdersLayout(), ShopLayout()

### Community 15 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 16 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 17 - "steps"
Cohesion: 0.08
Nodes (25): env, name, runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group (+17 more)

### Community 18 - "next"
Cohesion: 0.06
Nodes (55): SparePartsFilterProps, clearStoredSession(), TechnicianAuthContext, TechnicianAuthProvider(), TechnicianAuthValue, TechnicianRequest, useTechnicianAuth(), ApiError (+47 more)

### Community 19 - "Navbar"
Cohesion: 0.16
Nodes (19): FixxerLogo(), FixxerLogoProps, EXPLORE_LINKS, Footer(), LEGAL_LINKS, LINK_TABS, LinkTab(), MobileBottomNav() (+11 more)

### Community 20 - "components/SearchBar.tsx"
Cohesion: 0.17
Nodes (8): IndiaMartHero(), SearchBar(), SearchBarProps, SearchSuggestion, SuggestionGroups, ApplianceTypeCategory, fetchSuggestions(), SparePart

### Community 21 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, cn@^0.5.0, js-cookie@^3.0.5, lucide-react@^0.544.0, motion@^14.6.0, next@16.4.3, radix-ui@^1.8.1, react@19.2.4 (+8 more)

### Community 22 - "HeroOffersCarousel.tsx"
Cohesion: 0.33
Nodes (5): CAROUSEL_IMAGES, ApiOffer, getHomeOffers(), getShopOffers(), isSafeOfferHref()

### Community 23 - "ShopDock.tsx"
Cohesion: 0.30
Nodes (11): DockButton(), DockItem, ShopDock(), ShopDockProps, Separator(), Tooltip(), TooltipContent(), TooltipProvider() (+3 more)

### Community 24 - "admin/layout.tsx"
Cohesion: 0.29
Nodes (6): AdminLayout(), NAV_ITEMS, NAV_SECTIONS, NavItem, NavSection, Theme

### Community 25 - "ACFilterDrawer.tsx"
Cohesion: 0.23
Nodes (12): ACFilterDrawer(), CAPACITY_OPTIONS, ChoiceButton(), DEFAULT_FILTERS, FilterSection(), FilterState, getActiveFilterCount(), getFiltersFromParams() (+4 more)

### Community 26 - "app/page.tsx"
Cohesion: 0.22
Nodes (12): DifferenceSection(), POINTS, FloatingCallButton(), Hero(), TRUST_ITEMS, HeroOffersCarousel(), HomeShopSection(), InsuranceBanner() (+4 more)

### Community 27 - "app/orders/page.tsx"
Cohesion: 0.23
Nodes (12): applianceProductHref(), date(), Filter, hasInstallation(), money(), Order, OrderItem, OrdersPage() (+4 more)

### Community 28 - "ACFilterSidebar.tsx"
Cohesion: 0.25
Nodes (10): ACFilterSidebar(), CAPACITY_OPTIONS, ChoiceButton(), DEFAULT_FILTERS, FilterSection(), FilterState, getFiltersFromParams(), PriceInput() (+2 more)

### Community 29 - "ACDetailDesktop.tsx"
Cohesion: 0.33
Nodes (9): ACDetailDesktop(), ACDetailDesktopProps, ACProduct, DecisionCard(), formatAcType(), formatSpecificationKey(), SectionHeading(), ServiceCard() (+1 more)

### Community 30 - "ACDetailMobile.tsx"
Cohesion: 0.33
Nodes (9): ACDetailMobile(), ACDetailMobileProps, ACProduct, formatAcType(), formatSpecificationKey(), InfoTile(), Reason(), SectionHeading() (+1 more)

### Community 31 - "admin/page.tsx"
Cohesion: 0.11
Nodes (25): AdminDashboardPage(), badgeClass(), BookingSearchResult, count(), DashboardStats, DATE_PRESETS, DaySchedule, FollowUp (+17 more)

### Community 32 - "cn"
Cohesion: 0.50
Nodes (4): Badge(), badgeVariants, class-variance-authority@^0.7.1, class-variance-authority

### Community 33 - "AdminOrdersList.tsx"
Cohesion: 0.39
Nodes (5): AdminApplianceOrdersPage(), AdminOrdersList(), OrderType, STATUSES, AdminSparePartOrdersPage()

### Community 34 - "offers/page.tsx"
Cohesion: 0.36
Nodes (7): AdminOffersPage(), campaignStatus(), dateTimeInput(), EMPTY_FORM, Field(), Offer, OfferForm

### Community 35 - "utils.ts"
Cohesion: 0.32
Nodes (6): AdminSparePartsPage(), formatPrice(), clsx@^2.1.1, tailwind-merge@^3.5.0, clsx, tailwind-merge

### Community 36 - "OrderDetailsClient.tsx"
Cohesion: 0.39
Nodes (6): date(), money(), Order, OrderDetailsClient(), Tracking, OrderDetailsPage()

### Community 37 - "part-requests/page.tsx"
Cohesion: 0.30
Nodes (12): Action, AdminPartRequestsPage(), bookingLabel(), dateLabel(), partName(), refId(), technicianLabel(), approveAdminPartRequest() (+4 more)

### Community 38 - "ACDetailAccordion.tsx"
Cohesion: 0.43
Nodes (7): AccordionItem(), AccordionItemProps, ACDetailAccordion(), ACDetailAccordionProps, formatValue(), humanise(), ServiceRow()

### Community 39 - "ACProductOverview.tsx"
Cohesion: 0.43
Nodes (7): ACProductOverview(), ACProductOverviewProps, Benefit(), formatCurrency(), formatText(), Highlight(), toNumber()

### Community 40 - "app/layout.tsx"
Cohesion: 0.14
Nodes (15): BookingModal(), DESKTOP_POINTS, GoogleAuthProvider(), AuthProvider(), BookingContext, BookingContextType, BookingProvider(), CreatePartInquiryInput (+7 more)

### Community 41 - "ShopSearchDialog.tsx"
Cohesion: 0.25
Nodes (6): itemClass, PageItem, PAGES, ShopSearchDialogProps, cmdk@^1.1.1, cmdk

### Community 42 - "ShopPartHelpForm.tsx"
Cohesion: 0.36
Nodes (7): InfoStrip(), ReviewRow(), ShopPartHelpForm(), SparePartOption, Step, STEP_LABELS, StepHeading()

### Community 43 - "appliance-mappings/page.tsx"
Cohesion: 0.12
Nodes (37): AdminApplianceMappingsContent(), AdminApplianceMappingsPage(), ApplianceTimeline(), displayDate(), EMPTY_PAGE, errorMessage(), CustomerBookingTimelineDetails(), dateLabel() (+29 more)

### Community 44 - "feedback/page.tsx"
Cohesion: 0.29
Nodes (6): AdminFeedbackPage(), AdminFeedbackView, AdminUser, FeedbackEntry, FollowUp, STATUSES

### Community 45 - "services.ts"
Cohesion: 0.29
Nodes (5): AppliancesSection(), Service, SERVICE_IMAGES, SERVICES, SubCategory

### Community 46 - "scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, lint, lint:check, prepare, start, test (+2 more)

### Community 47 - "technicians/page.tsx"
Cohesion: 0.67
Nodes (3): FilterTab, TechniciansPage(), verificationBadgeClass()

### Community 49 - "LeadFormModal.tsx"
Cohesion: 0.50
Nodes (4): LeadForm(), LeadFormModal(), LeadFormModalProps, LeadFormType

### Community 52 - "cloudinary.ts"
Cohesion: 0.83
Nodes (3): optimizeCloudinaryUrl(), optimizeGalleryImages(), pickProductGalleryImages()

### Community 56 - "quality-checks.sh"
Cohesion: 0.53
Nodes (8): changed(), check_commits(), check_format(), check_secrets(), check_tests_hint(), fail(), quality-checks.sh script, warn()

### Community 57 - "ShopNavbar.tsx"
Cohesion: 0.14
Nodes (16): Cart, CartItem, CartPage(), Coupon, InstallOption, money(), Quote, LeadFormProps (+8 more)

### Community 60 - "ACSpecsTable.tsx"
Cohesion: 0.48
Nodes (6): ACSpecsTable(), ACSpecsTableProps, formatValue(), humanise(), normalise(), SpecRow

### Community 62 - "ops/page.tsx"
Cohesion: 0.33
Nodes (5): AdminOpsPage(), emptyThresholds, OverdueRow, REASONS, Thresholds

## Knowledge Gaps
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `admin-schedule.ts`, `ShopNavbar.tsx`, `lucide-react`, `ApplianceDetail.tsx`, `SparePartsPage.tsx`, `my-bookings/page.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `settlements/[id]/page.tsx`, `package.json`, `useAuth`, `checkout/page.tsx`, `ShopMaintenanceGate.tsx`, `next`, `Navbar`, `components/SearchBar.tsx`, `dependencies`, `HeroOffersCarousel.tsx`, `ShopDock.tsx`, `admin/layout.tsx`, `ACFilterDrawer.tsx`, `app/page.tsx`, `app/orders/page.tsx`, `ACFilterSidebar.tsx`, `admin/page.tsx`, `cn`, `AdminOrdersList.tsx`, `offers/page.tsx`, `utils.ts`, `OrderDetailsClient.tsx`, `part-requests/page.tsx`, `ACDetailAccordion.tsx`, `app/layout.tsx`, `ShopSearchDialog.tsx`, `ShopPartHelpForm.tsx`, `appliance-mappings/page.tsx`, `feedback/page.tsx`, `technicians/page.tsx`, `LeadFormModal.tsx`, `ShopNavbar.tsx`, `ops/page.tsx`?**
  _High betweenness centrality (0.288) - this node is a cross-community bridge._
- **Should `admin-schedule.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05175438596491228 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `admin-schedule.ts`, `ShopNavbar.tsx`, `lucide-react`, `ApplianceDetail.tsx`, `SparePartsPage.tsx`, `my-bookings/page.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `react`, `settlements/[id]/page.tsx`, `package.json`, `useAuth`, `checkout/page.tsx`, `Navbar`, `components/SearchBar.tsx`, `dependencies`, `HeroOffersCarousel.tsx`, `ShopDock.tsx`, `admin/layout.tsx`, `ACFilterDrawer.tsx`, `app/page.tsx`, `app/orders/page.tsx`, `ACFilterSidebar.tsx`, `ACDetailDesktop.tsx`, `ACDetailMobile.tsx`, `admin/page.tsx`, `AdminOrdersList.tsx`, `utils.ts`, `OrderDetailsClient.tsx`, `part-requests/page.tsx`, `app/layout.tsx`, `ShopSearchDialog.tsx`, `ShopPartHelpForm.tsx`, `appliance-mappings/page.tsx`, `services.ts`, `technicians/page.tsx`, `ShopNavbar.tsx`, `ops/page.tsx`?**
  _High betweenness centrality (0.235) - this node is a cross-community bridge._
- **Should `ShopNavbar.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05648148148148148 - nodes in this community are weakly interconnected._
- **Why does `useAuth()` connect `useAuth` to `admin-schedule.ts`, `ApplianceDetail.tsx`, `my-bookings/page.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `settlements/[id]/page.tsx`, `checkout/page.tsx`, `ShopMaintenanceGate.tsx`, `Navbar`, `admin/layout.tsx`, `app/orders/page.tsx`, `admin/page.tsx`, `AdminOrdersList.tsx`, `offers/page.tsx`, `utils.ts`, `OrderDetailsClient.tsx`, `part-requests/page.tsx`, `ShopPartHelpForm.tsx`, `appliance-mappings/page.tsx`, `feedback/page.tsx`, `technicians/page.tsx`, `LeadFormModal.tsx`, `ShopNavbar.tsx`, `ops/page.tsx`?**
  _High betweenness centrality (0.114) - this node is a cross-community bridge._
- **Should `lucide-react` be split into smaller, more focused modules?**
  _Cohesion score 0.05094905094905095 - nodes in this community are weakly interconnected._
- **Should `ApplianceDetail.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06321334503950835 - nodes in this community are weakly interconnected._