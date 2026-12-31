# Design

Team `WorkMapView` drops `strokeDasharray` from dependency `<path>` edges, drops `border-dashed`
from external blocker nodes, overview rows and the dependency legend swatch/line. Program
`ProgramWorkMapView` drops `strokeDasharray` from dependency edges and the legend line, and makes its
rose empty dependency note solid. Discovery remains the only dashed Work map treatment (group node,
overview row, list card, inspector group row and legend swatch).
