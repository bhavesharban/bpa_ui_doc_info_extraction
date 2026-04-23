sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "com/ibs/docinfoextraction/model/formatter",
    "sap/ui/core/BusyIndicator",
    "sap/m/MessageBox"
], (Controller, JSONModel, formatter, BusyIndicator, MessageBox) => {
    "use strict";
    var that, context, PropModel;

    return Controller.extend("com.ibs.docinfoextraction.controller.MasterPage", {
      formatter: formatter,
        onInit() {
            that = this;
            context = this;
            PropModel = this.getOwnerComponent().getModel("PropertyModel");

            var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            oRouter.getRoute("RouteMasterPage").attachPatternMatched(this._onRouteMatchedMaster, this);
            
        },
        _onRouteMatchedMaster : function(){
          that.fetchAllAttachments();
        },

        onUploadFile: function(){
            var that = this;
            if (!that.uploadFile) {
                that.uploadFile = sap.ui.xmlfragment("com.ibs.docinfoextraction.view.fragment.uploadfile", that);
                that.getView().addDependent(that.uploadFile);
            }
            that.uploadFile.open();
        },
        closeDialog : function(){
            that.uploadFile.close();
            that.uploadFile.destroy();
            that.uploadFile = undefined;
        },
        onRowSelection : function(oEvent){

          var oSelectedObj = oEvent.getSource().getBindingContext("DocumentDetails").getObject();

          var sId = oSelectedObj.id;
          var sStatus = oSelectedObj.status;

          if(sStatus === "DONE"){
            PropModel.setProperty("/NavFlag", true)
            BusyIndicator.show(0);
            debugger
  
            
              var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
              oRouter.navTo("DetailPage",{
                docId : sId
              });
          } else {
              MessageBox.information("Document is being processed as the Status in 'Pending'. Please refresh the document details and try again later!!")
          }

          
        },

        onFileUpload : function(oEvent){
          const oFileUploader = this.byId("fileUploader")

          const oUploadedFile = oEvent.getSource().oFileUpload.files[0]

          that.FileName = oUploadedFile.name;
          that.MimeType = oUploadedFile.type;

          const blob = new Blob([oUploadedFile], { type: oUploadedFile.type })

          that.blob = blob

          var reader = new FileReader();
          reader.onload = function (e) {
              debugger
              that.FileContent = e.currentTarget.result;
          }
          reader.readAsDataURL(oUploadedFile);

        },

        validateUpload : function(){

          var oFileUploader = sap.ui.getCore().byId("fileUploader")

          var bFlag = true

          if(oFileUploader.getValue() === undefined || oFileUploader.getValue() === null || oFileUploader.getValue() === ""){
            oFileUploader.setValueState("Error");
            oFileUploader.setValueStateText("Please upload the required document.")
            bFlag = false
          }

          return bFlag;

        },

        onCreate : function(){

          BusyIndicator.show(0);

          if(that.validateUpload() === true){

          var oPostingObject = {
            schemaName:"PurchaseDemo",
            fileName:that.FileName,
            mimeType:that.MimeType,
            fileContent:that.FileContent,
            }

          var url = that._getRuntimeBaseURL()+ "/odata/v4/po-invoice/createDocument";
            $.ajax({
                url: url,
                type: 'POST',
                contentType: 'application/json',
                data : JSON.stringify(oPostingObject),
                success: function (oData, response) {
                  debugger
                  // BusyIndicator.hide(0);

                  url = that._getRuntimeBaseURL()+  "/odata/v4/po-invoice/IvenDocExtAttachment('"+ oData.value[0].id+"')/FILE_CONTENT"  

                  $.ajax({
                    url: url,
                    type: "PUT",
                    data: that.blob, // Send binary data directly
                    processData: false, // Prevent jQuery from processing data
                    contentType: that.MimeType, // Set correct Content-Type
                    success: function () {
                        debugger;
                        that.closeDialog();
                        BusyIndicator.hide(0);

                        MessageBox.success("Document has been uploaded successfully", {
                          actions: [MessageBox.Action.OK],
                          emphasizedAction: MessageBox.Action.OK,
                          onClose: function (sAction) {

                            if(sAction === "OK"){
                              that.fetchAllAttachments();
                            }
                            
                          }
                        });

                  
                    },
                    error: function (jqXHR, textStatus, errorThrown) {
                      BusyIndicator.hide(0);
                        MessageBox.error("Upload failed: " + textStatus + " - " + errorThrown);
                    }
                });
                
                  
                  // that.getView().byId("tablerowvisible").setVisibleRowCount(oData.value[0].TO_LINEITEM.length);
                },
                error: function (error) {
                  BusyIndicator.hide();
                  var oXMLMsg, oXML;
                  if (context.isValidJsonString(error.responseText)) {
                    oXML = JSON.parse(error.responseText);
                    oXMLMsg = oXML.error["message"];
                  } else {
                    oXMLMsg = error.responseText;
                  }
                  MessageBox.error(oXMLMsg);
                }
              });
            }
        },

        
        isValidJsonString: function (sDataString) {
            var value = null;
            var oArrObj = null;
            var sErrorMessage = "";
            try {
              if (sDataString === null || sDataString === "" || sDataString === undefined) {
                throw "No data found.";
              }
              value = JSON.parse(sDataString);
              if (toString.call(value) === '[object Object]' && Object.keys(value).length > 0) {
                return true;
              } else {
                throw "Error";
              }
            } catch (errorMsg) {
              if (errorMsg === "No data found.") {
                sErrorMessage = errorMsg;
              } else {
                sErrorMessage = "Invalid JSON data."
              }
              return false;
            }
            return true;
          },

          _getRuntimeBaseURL: function () {
            var appId = this.getOwnerComponent().getManifestEntry("/sap.app/id");
            var appPath = appId.replaceAll(".", "/");
            var appModulePath = jQuery.sap.getModulePath(appPath);
  
            return appModulePath;
          },

        fetchAllAttachments : function(){

          BusyIndicator.show(0)

            var url = that._getRuntimeBaseURL()+ "/odata/v4/po-invoice/getDocument()";
            $.ajax({
                url: url,
                type: 'GET',
                contentType: 'application/json',
                success: function (oData, response) {
                  debugger
                  BusyIndicator.hide();
                  var oModel = new JSONModel();
                  oModel.setData(oData);
                  that.getView().setModel(oModel, "DocumentDetails");
                  // that.getView().byId("tablerowvisible").setVisibleRowCount(oData.value[0].TO_LINEITEM.length);
                },
                error: function (error) {
                  BusyIndicator.hide();
                  var oXMLMsg, oXML;
                  if (context.isValidJsonString(error.responseText)) {
                    oXML = JSON.parse(error.responseText);
                    oXMLMsg = oXML.error["message"];
                  } else {
                    oXMLMsg = error.responseText;
                  }
                  MessageBox.error(oXMLMsg);
                }
              });
        }
    });
});