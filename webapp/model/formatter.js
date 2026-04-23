sap.ui.define([], () => {
	"use strict";

	return {
		getState : function (sStatus) {
            var sState = null;
			switch (sStatus) {
				case "DONE":
				    sState = "Success";
					break;
				case "PENDING":
					sState = "Warning";
					break;
				default:
					sState = "None";
			}
			return sState;
		},
		getFormattedDate : function(sDate){
			var oDate = new Date(sDate);

			var oDateFormat = sap.ui.core.format.DateFormat.getDateTimeInstance({
				pattern: "dd-MM-yyyy HH:mm"
			});

			return oDateFormat.format(oDate);
		}
	};
});